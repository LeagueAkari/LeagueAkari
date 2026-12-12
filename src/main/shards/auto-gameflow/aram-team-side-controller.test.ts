import { makeAutoObservable, reaction, runInAction } from 'mobx'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AutoGameflowAramTeamSideController } from './aram-team-side-controller'
import type { AutoGameflowMainContext } from './context'

vi.mock('@main/i18n', () => ({
  i18next: {
    t: (key: string) => key
  }
}))

function createTestContext(overrides?: {
  region?: string
  gameMode?: string
  benchEnabled?: boolean
  localPlayerCellId?: number
  team?: number
  conversationId?: string | null
  enabled?: boolean
  visibleToTeam?: boolean
}) {
  const disposers: Array<() => void> = []
  const chatSend = vi.fn().mockResolvedValue(undefined)
  const warn = vi.fn()

  const settings = makeAutoObservable({
    autoSendARAMTeamSideEnabled: overrides?.enabled ?? true,
    autoSendARAMTeamSideVisibleToTeam: overrides?.visibleToTeam ?? false
  })

  const leagueClientData = makeAutoObservable({
    gameflow: {
      session: {
        map: {
          gameMode: overrides?.gameMode ?? 'ARAM'
        }
      }
    },
    champSelect: {
      session: {
        benchEnabled: overrides?.benchEnabled ?? true,
        localPlayerCellId: overrides?.localPlayerCellId ?? 0,
        myTeam: [
          {
            cellId: overrides?.localPlayerCellId ?? 0,
            team: overrides?.team ?? 1
          }
        ]
      }
    },
    chat: {
      conversations: {
        championSelect:
          overrides?.conversationId === null
            ? null
            : { id: overrides?.conversationId ?? 'champ-select-1' }
      }
    }
  })

  const leagueClientState = makeAutoObservable({
    auth: {
      region: overrides?.region ?? 'TENCENT'
    }
  })

  const context = {
    leagueClient: {
      data: leagueClientData,
      state: leagueClientState,
      api: {
        chat: {
          chatSend
        }
      }
    },
    logger: {
      warn
    },
    mobxUtils: {
      reaction: (
        expression: () => unknown,
        effect: (value: unknown) => void,
        options?: Parameters<typeof reaction>[2]
      ) => {
        const dispose = reaction(expression, effect, options)
        disposers.push(dispose)

        return dispose
      }
    },
    settings
  } as unknown as AutoGameflowMainContext

  return {
    context,
    chatSend,
    warn,
    settings,
    leagueClientData,
    dispose: () => {
      for (const dispose of disposers) {
        dispose()
      }
    }
  }
}

describe('AutoGameflowAramTeamSideController', () => {
  const cleanups: Array<() => void> = []

  afterEach(() => {
    while (cleanups.length) {
      cleanups.pop()?.()
    }
  })

  it('sends the ARAM team side notice when localPlayerCellId is 0', () => {
    const harness = createTestContext({
      localPlayerCellId: 0,
      team: 1
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowAramTeamSideController(harness.context)
    controller.watch()

    expect(harness.chatSend).toHaveBeenCalledTimes(1)
    expect(harness.chatSend).toHaveBeenCalledWith(
      'champ-select-1',
      '[League Akari] auto-gameflow-main.aram-team-side-1',
      'celebration'
    )
  })

  it('uses the TW2 translation key and team-visible message format when configured', () => {
    const harness = createTestContext({
      region: 'TW2',
      gameMode: 'KIWI',
      localPlayerCellId: 6,
      team: 2,
      visibleToTeam: true
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowAramTeamSideController(harness.context)
    controller.watch()

    expect(harness.chatSend).toHaveBeenCalledTimes(1)
    expect(harness.chatSend).toHaveBeenCalledWith(
      'champ-select-1',
      'auto-gameflow-main.aram-team-side-2-tw',
      undefined
    )
  })

  it('does not send for non-ARAM modes or when bench is disabled', () => {
    const harness = createTestContext({
      gameMode: 'CLASSIC',
      benchEnabled: false,
      localPlayerCellId: 0,
      team: 1
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowAramTeamSideController(harness.context)
    controller.watch()

    expect(harness.chatSend).not.toHaveBeenCalled()
  })

  it('waits until the champion select conversation id becomes available', () => {
    const harness = createTestContext({
      localPlayerCellId: 0,
      team: 1,
      conversationId: null
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowAramTeamSideController(harness.context)
    controller.watch()

    expect(harness.chatSend).not.toHaveBeenCalled()

    runInAction(() => {
      harness.leagueClientData.chat.conversations.championSelect = { id: 'champ-select-2' }
    })

    expect(harness.chatSend).toHaveBeenCalledTimes(1)
    expect(harness.chatSend).toHaveBeenCalledWith(
      'champ-select-2',
      '[League Akari] auto-gameflow-main.aram-team-side-1',
      'celebration'
    )
  })
})
