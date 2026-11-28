import { useStableComputed } from '@renderer-shared/composables/useStableComputed'
import { i18next } from '@renderer-shared/i18n'
import { useAutoChampConfigStore } from '@renderer-shared/shards/auto-champ-config/store'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useSecondaryWindowStore } from '@renderer-shared/shards/window-manager/store'
import { resolveChampionPresetKey } from '@shared/shards/auto-champ-config/preset'
import { CHAMPION_DATA_SOURCE_ORDER, type ChampionDataSourceId } from '@shared/types/champion-data'
import { formatError } from '@shared/utils/errors'
import { isAbortError } from '@shared/utils/queue-keeper'
import _ from 'lodash'
import {
  type ComputedRef,
  computed,
  onScopeDispose,
  shallowReactive,
  watch,
  watchEffect
} from 'vue'

import type { ChampionDataRendererContext, RuneAutomationState, RuneTask } from './context'
import { LoadoutExecutor, type RuneWriteProgress } from './loadout-executor'
import {
  type BindCurrentGameSource,
  type CurrentGameInput,
  type RecommendedLoadout,
  loadoutStatus
} from './source-contract'
import { useChampionDataStore } from './store'

const RETAIN_PHASES = new Set(['ChampSelect', 'GameStart', 'InProgress', 'Reconnect'])

interface SelectionState {
  target: CurrentGameInput
  locked: boolean
}

interface GameState {
  phase: 'paused' | 'ended' | 'champ-select' | 'in-game'
  target: CurrentGameInput | null
}

type Application = RuneAutomationState | { task: RuneTask; progress?: RuneWriteProgress }

export type CurrentGameState = ReturnType<typeof createCurrentGameState>

export function createCurrentGameState() {
  const loadouts = shallowReactive<Partial<Record<ChampionDataSourceId, RecommendedLoadout>>>({})

  return shallowReactive({
    loadouts,
    target: null as CurrentGameInput | null,
    cycle: 0,
    applied: false,
    manual: false,
    running: false,
    failure: null as { task: RuneTask; message: string | null; progress: RuneWriteProgress } | null,

    get active(): boolean {
      return this.target !== null
    },

    get championId(): number {
      return this.target?.championId ?? 0
    },

    get position(): string {
      return this.target?.assignedPosition ?? ''
    },

    automation: { status: 'inactive', reason: 'no-target' } as RuneAutomationState
  })
}

export class CurrentGameController {
  constructor(
    private readonly _context: ChampionDataRendererContext,
    private readonly _game: CurrentGameState,
    private readonly _sources: Record<ChampionDataSourceId, BindCurrentGameSource>,
    private readonly _executor: LoadoutExecutor
  ) {}

  setup() {
    const store = useChampionDataStore()
    const client = useLeagueClientStore()

    // A missing snapshot retains the last input. An explicit end or empty pick clears it.
    const selection = computed(() =>
      client.gameflow.phase === 'ChampSelect' ? this._selection() : null
    )

    const game = computed(() => this._readGame(selection.value?.target ?? null))

    watch(game, (state) => this._syncGame(state), { immediate: true })

    const input = computed(() => {
      const { target } = this._game
      return target && target.championId > 0 ? target : null
    })

    for (const id of CHAMPION_DATA_SOURCE_ORDER) {
      this._bindSource(id, input)
    }

    const locked = computed(() => {
      const pick = selection.value
      const target = this._game.target
      if (!pick?.locked || !target) {
        return false
      }

      return (
        pick.target.championId === target.championId &&
        pick.target.assignedPosition === target.assignedPosition &&
        pick.target.gameMode === target.gameMode &&
        pick.target.queueId === target.queueId
      )
    })

    const decision = useStableComputed(() => this._decide(locked.value), { flush: 'sync' })

    const application = computed<Application>(() => {
      const next = decision.value
      if ('status' in next) {
        return next
      }

      if (this._game.running || store.applying.runes) {
        return { status: 'applying' }
      }

      const failure = this._game.failure
      if (failure && _.isEqual(next, failure.task)) {
        if (failure.message !== null) {
          return { status: 'error', reason: 'apply', message: failure.message }
        }

        return { task: next, progress: failure.progress }
      }

      return { task: next }
    })

    watch(
      application,
      (next) => {
        if ('status' in next) {
          this._game.automation = next
          return
        }

        this._game.automation = { status: 'applying' }

        const { task, progress } = next
        const isCurrent = () => this._game.cycle === task.cycle && decision.value === task
        void this._applyRunes(task, isCurrent, progress)
      },
      { immediate: true }
    )

    onScopeDispose(() => {
      this._endGame()
      for (const id of CHAMPION_DATA_SOURCE_ORDER) {
        delete this._game.loadouts[id]
      }
    })
  }

  private _bindSource(id: ChampionDataSourceId, input: ComputedRef<CurrentGameInput | null>) {
    const { loadouts } = this._game

    const failed = (error: unknown) => {
      const message = formatError(error)
      this._context.logger.warn(`Champion Data source ${id} failed`, message)
      return loadoutStatus('load-error', message)
    }

    try {
      const read = this._sources[id](input)

      watchEffect(
        () => {
          try {
            loadouts[id] = read()
          } catch (error) {
            loadouts[id] = failed(error)
          }
        },
        { flush: 'sync' }
      )
    } catch (error) {
      loadouts[id] = failed(error)
    }
  }

  retryApplication() {
    const failure = this._game.failure
    if (failure) {
      this._game.failure = { ...failure, message: null }
    }
  }

  private _selection(): SelectionState | null {
    const client = useLeagueClientStore()
    const session = client.champSelect.session
    const queue = client.gameflow.session?.gameData.queue
    if (!session || !queue || session.isSpectating) {
      return null
    }

    const self = (session.myTeam ?? []).find(
      (player) => player.cellId === session.localPlayerCellId
    )
    if (!self) {
      return null
    }

    const picks = (session.actions ?? [])
      .flat()
      .filter((action) => action.actorCellId === self.cellId && action.type === 'pick')

    // Match the client's pickAction/isDonePicking: unfinished actions take precedence,
    // and an assigned champion with no pick action is already determined by the system.
    const pick =
      picks.find((action) => !action.completed) ?? picks.find((action) => action.completed)

    return {
      target: {
        championId: self.championId,
        assignedPosition: self.assignedPosition?.toLowerCase() ?? '',
        gameMode: queue.gameMode,
        queueType: queue.type,
        queueId: queue.id
      },
      locked: Array.isArray(session.actions) && (pick ? pick.completed : self.championId > 0)
    }
  }

  private _readGame(selection: CurrentGameInput | null): GameState {
    const client = useLeagueClientStore()
    const phase = client.gameflow.phase
    if (!client.isConnected || !phase) {
      return { phase: 'paused', target: null }
    }

    // Only phases delimit the lifecycle: gameflow can retain the previous game's ID
    // until the current champion selection is about to enter GameStart.
    if (!RETAIN_PHASES.has(phase)) {
      return { phase: 'ended', target: null }
    }

    if (phase === 'ChampSelect') {
      return { phase: 'champ-select', target: selection }
    }

    return { phase: 'in-game', target: this._inGameTarget() }
  }

  private _inGameTarget(): CurrentGameInput | null {
    const client = useLeagueClientStore()
    const game = client.gameflow.session?.gameData
    const puuid = client.summoner.me?.puuid
    if (!game?.queue || !puuid) {
      return null
    }

    const isSelf = (player: { puuid: string }) => player.puuid === puuid

    const self = game.teamOne?.find(isSelf) ?? game.teamTwo?.find(isSelf)
    const selection = game.playerChampionSelections?.find(isSelf)
    const championId =
      selection && selection.championId > 0 ? selection.championId : (self?.championId ?? 0)
    if (championId <= 0) {
      return null
    }

    return {
      championId,
      assignedPosition:
        self?.selectedPosition?.toLowerCase() ||
        (this._game.championId === championId ? this._game.position : ''),
      gameMode: game.queue.gameMode,
      queueType: game.queue.type,
      queueId: game.queue.id
    }
  }

  private _syncGame(game: GameState) {
    if (game.phase === 'paused') {
      return
    }

    if (game.phase === 'ended') {
      this._endGame()
      return
    }

    const { target } = game
    if (!target || _.isEqual(target, this._game.target)) {
      return
    }

    const key = (value: CurrentGameInput | null) =>
      value && `${value.championId}:${value.assignedPosition}:${value.gameMode}:${value.queueId}`

    if (key(target) !== key(this._game.target)) {
      this._game.cycle++

      this._game.applied = false
      this._game.manual = false
      this._game.failure = null
    }

    this._game.target = target
  }

  private _endGame() {
    this._game.cycle++
    this._game.target = null

    this._game.applied = false
    this._game.manual = false
    this._game.failure = null

    this._game.automation = { status: 'inactive', reason: 'no-target' }
  }

  private _decide(locked: boolean): RuneAutomationState | RuneTask {
    const target = this._game.target
    if (!target) {
      return { status: 'inactive', reason: 'no-target' }
    }

    const store = useChampionDataStore()
    const client = useLeagueClientStore()
    const window = useSecondaryWindowStore()
    if (!client.isConnected) {
      return { status: 'waiting', reason: 'disconnected' }
    }

    if (client.gameflow.phase !== 'ChampSelect') {
      return { status: 'inactive', reason: 'in-game' }
    }

    if (target.championId <= 0) {
      return { status: 'waiting', reason: 'champion' }
    }

    if (this._game.manual) {
      return { status: 'skipped', reason: 'manual' }
    }

    if (this._game.applied) {
      return { status: 'applied' }
    }

    const presetStore = useAutoChampConfigStore()
    if (store.settings.automation.enabled && !presetStore.isReady) {
      return { status: 'waiting', reason: 'presets' }
    }

    const presets = presetStore.settings
    const saved = presets.runesV2[target.championId]
    const presetKey = resolveChampionPresetKey(
      saved,
      target.gameMode,
      target.queueType,
      target.assignedPosition
    )
    if (presets.enabled && presetKey && saved?.[presetKey]) {
      return { status: 'skipped', reason: 'preset' }
    }

    const source = store.effectiveDefaultSource
    const loadout = source && this._game.loadouts[source]
    if (!source || !loadout) {
      return { status: 'skipped', reason: 'source-unavailable' }
    }

    const runes = loadout.runes
    if (
      runes.status === 'source-unavailable' ||
      runes.status === 'unsupported-mode' ||
      runes.status === 'missing-position'
    ) {
      return { status: 'skipped', reason: runes.status }
    }

    if (!store.settings.automation.enabled) {
      return { status: 'inactive', reason: 'disabled' }
    }

    // Minimizing preserves show; an explicit hide clears it even while status is minimized.
    if (!window.show) {
      return { status: 'waiting', reason: 'hidden' }
    }

    if (!locked) {
      return { status: 'waiting', reason: 'lock' }
    }

    switch (runes.status) {
      case 'idle':
        return { status: 'waiting', reason: 'refresh' }
      case 'loading':
        return { status: 'waiting', reason: 'recommendation' }
      case 'empty':
        return { status: 'skipped', reason: 'empty' }
      case 'load-error':
        return { status: 'error', reason: 'load', message: runes.error }
      case 'ready':
        return { cycle: this._game.cycle, source, queryKey: loadout.queryKey, runes: runes.value }
    }
  }

  private async _applyRunes(
    task: RuneTask,
    isCurrent: () => boolean,
    progress: RuneWriteProgress = {}
  ) {
    const name = `[${i18next.t('appName', { ns: 'common' })}] ${useLeagueClientStore().gameData.championName(this._game.target!.championId)}`

    this._game.running = true
    this._game.failure = null

    try {
      await this._executor.setRunes(task.runes, name, progress, isCurrent)

      if (task.cycle === this._game.cycle) {
        this._game.applied = true
      }
    } catch (error) {
      if (!isAbortError(error) && isCurrent()) {
        const message = formatError(error)
        this._game.failure = { task, message, progress }
        this._context.logger.warn('Automatic rune application failed', message)
      }
    } finally {
      this._game.running = false
    }
  }
}
