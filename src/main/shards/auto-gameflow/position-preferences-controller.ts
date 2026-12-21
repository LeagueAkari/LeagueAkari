import {
  type LobbyPositionPreferencePayload,
  resolveLobbyPositionPreferencePayload,
  resolveLobbyPositionPreferenceQueueKey
} from '@shared/shards/auto-gameflow'
import type { LocalMember } from '@shared/types/league-client/lobby'
import { formatError } from '@shared/utils/errors'
import { compareShallow } from 'mobx'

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

export class AutoGameflowPositionPreferencesController {
  private _appliedLobbyKey: string | null = null

  constructor(private readonly _context: AutoGameflowMainContext) {}

  watch() {
    const { leagueClient, logger, mobxUtils, settings } = this._context

    mobxUtils.reaction(
      () => {
        const lobby = leagueClient.data.lobby.lobby

        return [
          settings.autoSelectPositionEnabled,
          leagueClient.data.gameflow.phase,
          lobby ? lobby.partyId : null,
          lobby ? lobby.gameConfig.queueId : null,
          lobby ? lobby.gameConfig.showPositionSelector : false,
          lobby ? lobby.gameConfig.showQuickPlaySlotSelection : false,
          lobby ? lobby.gameConfig.isCustom : false,
          lobby ? Boolean(lobby.localMember) : false
        ] as const
      },
      async ([
        enabled,
        phase,
        partyId,
        queueId,
        showPositionSelector,
        showQuickPlaySlotSelection,
        isCustom,
        hasLocalMember
      ]) => {
        if (!enabled) {
          this._appliedLobbyKey = null
          return
        }

        if (partyId === null || queueId === null) {
          this._appliedLobbyKey = null
          return
        }

        if (!phase || RESET_LOBBY_SESSION_PHASES.has(phase)) {
          this._appliedLobbyKey = null
          return
        }

        if (phase !== 'Lobby') {
          return
        }

        if (!showPositionSelector || showQuickPlaySlotSelection || isCustom) {
          this._appliedLobbyKey = null
          return
        }

        if (!hasLocalMember) {
          return
        }

        const queueKey = resolveLobbyPositionPreferenceQueueKey(queueId)
        if (!queueKey) {
          this._appliedLobbyKey = null
          return
        }

        const rule = settings.autoPositionPreferences[queueKey]
        if (!rule?.enabled) {
          this._appliedLobbyKey = null
          return
        }

        const lobbyKey = `${partyId || 'no-party'}:${queueId}`
        if (this._appliedLobbyKey === lobbyKey) {
          return
        }

        const payload = resolveLobbyPositionPreferencePayload(rule)
        if (!payload) {
          this._appliedLobbyKey = lobbyKey
          logger.warn(
            `Skipped auto-selecting position preferences for queue ${queueId}: invalid duplicate preferences (${rule.firstPreference}/${rule.secondPreference})`
          )
          return
        }

        const currentLobby = leagueClient.data.lobby.lobby
        if (!currentLobby) {
          this._appliedLobbyKey = null
          return
        }

        this._appliedLobbyKey = lobbyKey

        if (isPositionPreferenceAlreadyApplied(currentLobby.localMember, payload)) {
          logger.debug(
            `Lobby position preferences already match for queue ${queueId} (${payload.firstPreference}/${payload.secondPreference}), skipping`
          )
          return
        }

        logger.info(
          `Auto-selecting lobby position preferences for queue ${queueId}: ${payload.firstPreference} / ${payload.secondPreference}`
        )

        try {
          await leagueClient.api.lobby.setPositionPreferences(
            payload.firstPreference,
            payload.secondPreference
          )
        } catch (error) {
          logger.warn(
            `Failed to auto-select lobby position preferences for queue ${queueId}: ${formatError(error)}`
          )
        }
      },
      { equals: compareShallow, fireImmediately: true }
    )
  }
}
