import {
  type LobbyPositionPreferencePayload,
  resolveLobbyPositionPreferencePayload,
  resolveLobbyPositionPreferenceQueueKey
} from '@shared/shards/auto-gameflow'
import type { LocalMember } from '@shared/types/league-client/lobby'
import { formatError } from '@shared/utils/errors'
import { compareShallow, observable, runInAction } from 'mobx'

import type { AutoGameflowMainContext } from './context'

const RESET_LOBBY_SESSION_PHASES = new Set<string>([
  'None',
  'GameStart',
  'InProgress',
  'Reconnect',
  'WaitingForStats',
  'PreEndOfGame',
  'EndOfGame',
  'TerminatedInError'
])

function isPositionPreferenceAlreadyApplied(
  localMember:
    Pick<LocalMember, 'firstPositionPreference' | 'secondPositionPreference'> | undefined,
  payload: LobbyPositionPreferencePayload
): boolean {
  if (!localMember) {
    return false
  }

  const currentFirst = localMember.firstPositionPreference?.toUpperCase() || 'UNSELECTED'
  const currentSecond = localMember.secondPositionPreference?.toUpperCase() || 'UNSELECTED'

  if (payload.firstPreference === 'FILL') {
    return currentFirst === 'FILL' && (currentSecond === 'UNSELECTED' || currentSecond === 'FILL')
  }

  return currentFirst === payload.firstPreference && currentSecond === payload.secondPreference
}

interface PositionSession {
  key: string
  status: 'pending' | 'ready' | 'failed'
}

export class AutoGameflowPositionPreferencesController {
  private readonly _session = observable.box<PositionSession | null>(null, { deep: false })

  constructor(private readonly _context: AutoGameflowMainContext) {}

  private _readLobby() {
    const { leagueClient, settings } = this._context
    const lobby = leagueClient.data.lobby.lobby
    const config = lobby?.gameConfig
    const queueKey =
      config?.showPositionSelector && !config.showQuickPlaySlotSelection && !config.isCustom
        ? resolveLobbyPositionPreferenceQueueKey(config.queueId)
        : null

    return {
      enabled: settings.autoSelectPositionEnabled,
      connected: leagueClient.state.isConnected,
      phase: leagueClient.data.gameflow.phase,
      queueId: config?.queueId ?? null,
      queueKey,
      lobbyKey: lobby?.localMember
        ? `${lobby.localMember.puuid}:${lobby.partyId}:${lobby.gameConfig.queueId}`
        : null
    }
  }

  get readyForMatchmaking() {
    const { enabled, connected, phase, queueKey, lobbyKey } = this._readLobby()
    const session = this._session.get()
    const current = session?.key === lobbyKey ? session : null

    // 关闭开关无法撤回已经发出的请求，同一房间仍需等待它结束。
    if (current?.status === 'pending') {
      return false
    }

    if (
      !enabled ||
      !queueKey ||
      !this._context.settings.autoPositionPreferences[queueKey].enabled
    ) {
      return true
    }

    return connected && phase === 'Lobby' && current?.status === 'ready'
  }

  watch() {
    const { leagueClient, logger, mobxUtils, settings } = this._context

    mobxUtils.reaction(
      () => this._readLobby(),
      async ({ enabled, connected, phase, queueId, queueKey, lobbyKey }, previous) => {
        if (enabled && previous?.enabled === false) {
          this._session.set(null)
        }

        // 断线会清空本地快照，重连时 phase 和 lobby 也可能分开到达。
        if (!connected) {
          return
        }

        const changedQueue =
          previous?.connected && previous.queueId !== null && previous.queueId !== queueId
        if (changedQueue || (phase && RESET_LOBBY_SESSION_PHASES.has(phase))) {
          this._session.set(null)
        }

        if (!enabled || phase !== 'Lobby' || !queueKey) {
          return
        }

        if (!lobbyKey || this._session.get()?.key === lobbyKey) {
          return
        }

        // 分模式开关和位置只在进房时取值，避免取消匹配回房后覆盖手动调整。
        const rule = settings.autoPositionPreferences[queueKey]
        if (!rule?.enabled) {
          this._session.set({ key: lobbyKey, status: 'ready' })
          return
        }

        const payload = resolveLobbyPositionPreferencePayload(rule)
        if (!payload) {
          this._session.set({ key: lobbyKey, status: 'failed' })
          logger.warn(
            `Skipped auto-selecting position preferences for queue ${queueId}: invalid duplicate preferences (${rule.firstPreference}/${rule.secondPreference})`
          )
          return
        }

        if (
          isPositionPreferenceAlreadyApplied(leagueClient.data.lobby.lobby?.localMember, payload)
        ) {
          this._session.set({ key: lobbyKey, status: 'ready' })
          logger.debug(
            `Lobby position preferences already match for queue ${queueId} (${payload.firstPreference}/${payload.secondPreference}), skipping`
          )
          return
        }

        logger.info(
          `Auto-selecting lobby position preferences for queue ${queueId}: ${payload.firstPreference} / ${payload.secondPreference}`
        )

        const pending: PositionSession = { key: lobbyKey, status: 'pending' }
        let status: PositionSession['status'] = 'failed'
        try {
          const api = leagueClient.api.lobby
          this._session.set(pending)
          await api.setPositionPreferences(payload.firstPreference, payload.secondPreference)
          status = 'ready'
        } catch (error) {
          logger.warn(
            `Failed to auto-select lobby position preferences for queue ${queueId}: ${formatError(error)}`
          )
        } finally {
          // 旧请求返回时不能放行另一个房间，或同房重新开启总开关后的新请求。
          if (this._session.get() === pending) {
            runInAction(() => this._session.set({ key: lobbyKey, status }))
          }
        }
      },
      { equals: compareShallow, fireImmediately: true }
    )
  }
}
