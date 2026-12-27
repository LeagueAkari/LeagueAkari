import type { ChampSelectSession, GridChamp } from '@shared/types/league-client/champ-select'
import { reaction } from 'mobx'
import { describe, expect, it, onTestFinished, vi } from 'vitest'

import { AkariApiState } from '../akari-api/state'
import type { LeagueClientData } from '../league-client/lc-state'
import { ChampSelectState } from '../league-client/lc-state/champ-select'
import type { SgpState } from '../sgp/state'
import { AutoSelectActionExecutor } from './action-executor'
import { AutoSelectBanPickController } from './ban-pick-controller'
import type { AutoSelectMainContext } from './context'
import type { AutoSelectLocalMessageService } from './local-message-service'
import { type AutoPickBanStrategy, AutoSelectSettings, AutoSelectState } from './state'

vi.mock('@main/i18n', () => ({ i18next: { t: (key: string) => key } }))

function setup() {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  const settings = new AutoSelectSettings()
  settings.setPickConfig('ranked', {
    enabled: true,
    showIntent: true,
    champions: { middle: [103] }
  })

  const champSelect = new ChampSelectState()
  champSelect.setCurrentPickableChampionArray([103])
  champSelect.setGridChampion({ id: 103, selectionStatus: {} } as GridChamp)

  const data = {
    champSelect,
    gameflow: {
      session: { gameData: { queue: { gameMode: 'CLASSIC', type: 'RANKED_SOLO_5x5' } } }
    },
    lobbyTeamBuilder: { champSelect: { subsetChampionList: [] } },
    gameData: { championName: String }
  } as unknown as LeagueClientData
  const api = new AkariApiState()
  const sgp = { availability: { sgpServerId: '' }, leagueServers: api.leagueServers } as SgpState
  const action = vi.fn().mockResolvedValue(undefined)
  const context = {
    state: new AutoSelectState(data, settings, api, sgp),
    leagueClient: { data, api: { champSelect: { action } } },
    logger: { info: vi.fn() },
    mobxUtils: {
      reaction: (...args: Parameters<typeof reaction>) => {
        const dispose = reaction(...args)
        onTestFinished(() => dispose())
        return dispose
      }
    }
  } as unknown as AutoSelectMainContext
  const messages = { send: vi.fn() } as unknown as AutoSelectLocalMessageService
  const executor = new AutoSelectActionExecutor(context, messages)
  new AutoSelectBanPickController(context, messages, executor).watch()

  return { champSelect, action, settings, state: context.state }
}

describe('automatic pick intent', () => {
  const waitingForPick = (phase: string) =>
    ({
      localPlayerCellId: 4,
      myTeam: [{ cellId: 4, assignedPosition: 'middle' }],
      timer: { phase, isInfinite: true },
      actions: [
        [{ id: 10, actorCellId: 0, type: 'pick', championId: 0, completed: false }],
        [{ id: 15, actorCellId: 4, type: 'pick', championId: 0, completed: false }]
      ]
    }) as ChampSelectSession

  it.each(['PLANNING', 'BAN_PICK'])(
    'uses the upcoming local pick while waiting in %s',
    async (phase) => {
      const { champSelect, action } = setup()
      const session = waitingForPick(phase)

      champSelect.setSession(session)
      await vi.runAllTimersAsync()
      expect(action.mock.calls).toEqual([[15, { championId: 103 }]])

      champSelect.setSession({
        ...session,
        actions: [session.actions[0], [{ ...session.actions[1][0], championId: 99 }]]
      })
      await vi.runAllTimersAsync()
      expect(action).toHaveBeenCalledOnce()
    }
  )

  it('replaces a pending intent when the same action becomes ready to lock', async () => {
    const { champSelect, action, settings } = setup()
    settings.setPickConfig('ranked', { strategy: 'lock-in-immediately', delaySeconds: 1 })
    const session = waitingForPick('BAN_PICK')
    champSelect.setSession(session)
    await vi.advanceTimersByTimeAsync(500)

    champSelect.setSession({
      ...session,
      actions: [
        [{ ...session.actions[0][0], completed: true }],
        [{ ...session.actions[1][0], championId: 103 }]
      ]
    })

    await vi.runAllTimersAsync()
    expect(action.mock.calls).toEqual([[15, { type: 'pick', championId: 103, completed: true }]])
  })
})

describe.each(['ban', 'pick'])('automatic %s lock-in', (type) => {
  const setupLockIn = (strategy: AutoPickBanStrategy = 'lock-in-immediately') => {
    const { champSelect, action, settings, state } = setup()
    const config = {
      enabled: true,
      strategy,
      delaySeconds: 1,
      champions: { middle: [103] }
    }
    settings.setBanConfig('ranked', config)
    settings.setPickConfig('ranked', config)
    champSelect.setCurrentBannableChampionArray([103])

    const update = (cellId: number, id: number, championId: number) => {
      champSelect.setSession({
        localPlayerCellId: cellId,
        myTeam: [{ cellId, assignedPosition: 'middle' }],
        timer: { phase: 'BAN_PICK', isInfinite: true },
        actions: [[{ id, actorCellId: cellId, type, championId, completed: false }]]
      } as ChampSelectSession)
    }

    const pending = () => (type === 'ban' ? state.delayedBan : state.delayedPick)
    return { action, update, champSelect, pending }
  }

  it.each([
    { cellId: 6, id: 12 },
    { cellId: 5, id: 12 },
    { cellId: 6, id: 11 }
  ])('replaces the pending lock-in for cell $cellId and action $id', async ({ cellId, id }) => {
    const { action, update, pending } = setupLockIn()
    update(5, 11, 0)
    await vi.advanceTimersByTimeAsync(500)
    update(cellId, id, 103)

    await vi.advanceTimersByTimeAsync(500)
    expect(action).not.toHaveBeenCalled()
    await vi.runAllTimersAsync()
    expect(action.mock.calls).toEqual([[id, { type, championId: 103, completed: true }]])
    expect(pending()).toBeNull()
  })

  it('keeps the lock-in cancellable when the hover request finishes late', async () => {
    const { action, update, champSelect, pending } = setupLockIn('show-and-lock-in')
    const hover = Promise.withResolvers<void>()
    action.mockReturnValueOnce(hover.promise)

    update(5, 11, 0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(action.mock.calls).toEqual([[11, { type, championId: 103, completed: false }]])

    update(5, 11, 103)
    hover.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(pending()?.completed).toBe(true)

    champSelect.setSession(null)
    await vi.runAllTimersAsync()
    expect(action).toHaveBeenCalledOnce()
  })

  it('keeps the original deadline when the same action briefly shows the champion', async () => {
    const { action, update } = setupLockIn()
    update(5, 11, 0)
    await vi.advanceTimersByTimeAsync(500)
    update(5, 11, 103)

    await vi.advanceTimersByTimeAsync(500)
    expect(action.mock.calls).toEqual([[11, { type, championId: 103, completed: true }]])
    await vi.runAllTimersAsync()
    expect(action).toHaveBeenCalledOnce()
  })
})
