import { i18next } from '@renderer-shared/i18n'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type { Qq101RendererContext } from '@secondary-window/qq101/source-context'
import type { MayhemItemType, MayhemRarity } from '@shared/data-adapter/qq101/mayhem'
import type { Qq101PairQuery } from '@shared/http-api-axios-helper/qq101'
import type { Qq101ChampionDataPreferences } from '@shared/types/champion-data'
import { formatError } from '@shared/utils/errors'
import { isAbortError } from '@shared/utils/queue-keeper'
import isEqual from 'lodash/isEqual'
import { onScopeDispose, watch } from 'vue'

import { CHAMPION_DATA_MAIN_NAMESPACE } from '../context'
import type { ChampionDataCommands } from '../source-contract'
import type { Qq101ChampionDataLoader } from './data-loader'
import { Qq101PagesController } from './pages-controller'
import type { Qq101MayhemBoard, RankingBoard } from './types'

export class Qq101ChampionDataController {
  readonly pages: Qq101PagesController

  private _abortController: AbortController | null = null

  private _preferencesWrite: Promise<void> = Promise.resolve()

  constructor(
    private readonly _context: Qq101RendererContext,
    private readonly _loader: Qq101ChampionDataLoader,
    private readonly _commands: Pick<ChampionDataCommands, 'setRunes'>
  ) {
    this.pages = new Qq101PagesController(_context, _loader)
  }

  private get _state() {
    return this._context.state
  }

  setup() {
    onScopeDispose(() => this.cancel())

    watch(
      () => this._context.canRequest,
      (enabled) => {
        if (enabled) {
          void this._load()
          return
        }

        this.cancel()

        Object.assign(this._state, {
          patches: [],
          mayhemPatches: [],
          overview: null,
          requestedPreferences: null,
          loadedPreferences: null,
          error: null
        })
      },
      { flush: 'sync', immediate: true }
    )
  }

  refresh() {
    return this._load(undefined, true)
  }

  changePreferences(update: Partial<Qq101ChampionDataPreferences>) {
    return this._load(update)
  }

  changeMode(mode: Qq101ChampionDataPreferences['mode']) {
    return this._load({ mode, patch: null, position: 'all' })
  }

  changePosition(position: Qq101ChampionDataPreferences['position']) {
    return this._load({ position })
  }

  changePatch(patch: string) {
    return this._load({ patch })
  }

  changeTier(tier: number) {
    return this._load({ tier })
  }

  selectChampion(championId: number, position?: string, originId?: string) {
    return this.pages.openChampion(championId, position, originId)
  }

  changeBoard(board: RankingBoard) {
    this._state.board = board

    return this._load()
  }

  changeRarity(value: MayhemRarity) {
    this._state.rarity = value

    return this._load()
  }

  changeItemType(value: MayhemItemType) {
    this._state.itemType = value

    return this._load()
  }

  queryPairs(query: Qq101PairQuery) {
    this._state.pairQuery = query
    this._state.overview = null

    return this._load()
  }

  async applyRunes(pageId: string, index: number) {
    const selection = this.pages.getRuneSelection(pageId, index)
    const client = useLeagueClientStore()
    if (!client.isConnected || !selection) {
      throw new Error('Rune recommendation is not ready')
    }

    await this._commands.setRunes(
      selection.runes,
      `[${i18next.t('appName', { ns: 'common' })}] ${client.gameData.championName(selection.championId)}`
    )
  }

  cancel() {
    this.pages.clear()

    this._abortController?.abort()
    this._abortController = null

    this._state.isLoading = false
  }

  private get _selection(): Qq101MayhemBoard {
    const { board, pairQuery, rarity, itemType } = this._state

    switch (board) {
      case 'augments':
        return { board, rarity }
      case 'items':
        return { board, itemType }
      case 'synergies':
        return { board, query: pairQuery }
      case 'champions':
        return { board }
    }
  }

  private async _load(
    preferencesUpdate?: Partial<Qq101ChampionDataPreferences>,
    refresh = false
  ): Promise<boolean> {
    if (!this._context.canRequest) {
      return false
    }

    this.pages.cancelVersionRequest('rankings')

    this._abortController?.abort()
    this._abortController = new AbortController()
    const { signal } = this._abortController

    const { state, settings, ipc } = this._context
    const selection = this._selection
    const preferences = {
      ...(state.requestedPreferences ?? settings.qq101Preferences),
      ...preferencesUpdate
    }

    state.isLoading = true
    state.error = null
    state.requestedPreferences = preferences

    try {
      const { query, patches } = await this._loader.resolveQuery(
        preferences,
        signal,
        selection.board
      )
      signal.throwIfAborted()

      state.requestedPreferences = query

      if (query.mode === 'ranked') {
        state.patches = patches
      } else if (query.mode === 'aram_mayhem' && patches.length) {
        state.mayhemPatches = patches
      }

      const overview = await this._loader.loadOverview(query, signal, selection, refresh)
      signal.throwIfAborted()

      // 已发出的设置写入无法取消，等它完成后再保存最新查询。
      const saved = query.mode === 'aram_mayhem' ? { ...query, patch: null } : query
      const write = this._preferencesWrite.then(async () => {
        if (!signal.aborted && !isEqual(saved, settings.qq101Preferences)) {
          await ipc.call(CHAMPION_DATA_MAIN_NAMESPACE, 'setQq101Preferences', saved)
        }
      })
      this._preferencesWrite = write.catch(() => {})

      await write
      signal.throwIfAborted()

      state.overview = overview
      state.loadedPreferences = query

      if (query.mode === 'classic') {
        await this._loadClassicLanes(signal)
      }

      return !signal.aborted
    } catch (error) {
      if (!signal.aborted && !isAbortError(error)) {
        state.error = formatError(error)
        this._context.logger.warn('QQ101 champion data request failed', state.error)
      }

      return false
    } finally {
      if (!signal.aborted) {
        this._abortController = null
        state.isLoading = false
      }
    }
  }

  private async _loadClassicLanes(signal: AbortSignal) {
    const { state, logger } = this._context
    if (state.classicLanes.status !== 'ready') {
      state.classicLanes = { status: 'loading' }
    }

    try {
      const data = await this._loader.loadClassicLanes(signal)
      if (!signal.aborted) {
        state.classicLanes = data.champions.length ? { status: 'ready', data } : { status: 'empty' }
      }
    } catch (error) {
      if (!signal.aborted && !isAbortError(error)) {
        const message = formatError(error)
        state.classicLanes = { status: 'error', message }

        logger.warn('QQ101 classic lanes failed', message)
      }
    }
  }
}
