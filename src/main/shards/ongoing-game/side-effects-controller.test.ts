import { makeAutoObservable, reaction, runInAction } from 'mobx'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { OngoingGameMainContext } from './context'
import { OngoingGameSideEffectsController } from './side-effects-controller'

vi.mock('@main/i18n', () => ({
  i18next: {
    t: (key: string) => key
  }
}))

function createHarness() {
  const disposers: Array<() => void> = []
  const chatSend = vi.fn().mockResolvedValue(undefined)

  const leagueClientData = makeAutoObservable({
    gameflow: {
      phase: 'Lobby' as string | null
    },
    lobby: {
      lobby: {
        gameConfig: {
          isCustom: true
        }
      } as { gameConfig?: { isCustom?: boolean } } | null
    },
    summoner: {
      me: { puuid: 'self-puuid' }
    },
    chat: {
      conversations: {
        championSelect: null as { id: string } | null,
        customGame: null as { id: string } | null
      }
    }
  })

  const state = makeAutoObservable({
    draft: null as object | null,
    queryStage: {
      phase: 'lobby' as 'lobby' | 'champ-select' | 'in-game' | 'unavailable' | 'draft',
      gameInfo: null as { gameId?: number; queueType?: string } | null
    },
    teams: {} as Record<string, string[]>,
    savedInfo: {} as Record<string, { tag: string | null }>,
    summoner: {} as Record<string, { gameName: string; tagLine: string }>
  })

  const context = {
    leagueClient: {
      data: leagueClientData,
      state: { auth: null },
      api: {
        chat: {
          chatSend
        }
      }
    },
    logger: {
      info: vi.fn(),
      warn: vi.fn()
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
    savedPlayer: {
      saveEncounteredGame: vi.fn(),
      saveSavedPlayer: vi.fn()
    },
    state
  } as unknown as OngoingGameMainContext

  return {
    context,
    chatSend,
    leagueClientData,
    state,
    dispose: () => {
      for (const dispose of disposers) {
        dispose()
      }
    }
  }
}

describe('OngoingGameSideEffectsController tagged player reminders', () => {
  const cleanups: Array<() => void> = []

  afterEach(() => {
    while (cleanups.length) {
      cleanups.pop()?.()
    }
  })

  it('sends tagged player reminders in a custom game lobby and re-reminds if the player rejoins', () => {
    const harness = createHarness()
    cleanups.push(harness.dispose)

    const controller = new OngoingGameSideEffectsController(harness.context)
    controller.watch()

    runInAction(() => {
      harness.leagueClientData.chat.conversations.customGame = { id: 'custom-room-1' }
      harness.state.teams = { LOBBY: ['self-puuid', 'tagged-1'] }
      harness.state.summoner = {
        'tagged-1': { gameName: 'RuleBreaker', tagLine: '0001' }
      }
      harness.state.savedInfo = {
        'tagged-1': { tag: 'breaks custom rules' }
      }
    })

    expect(harness.chatSend).toHaveBeenCalledTimes(1)
    expect(harness.chatSend).toHaveBeenCalledWith(
      'custom-room-1',
      '[ongoing-game-main.taggedPlayer: RuleBreaker#0001]: \nbreaks custom rules',
      'celebration'
    )

    // Another untagged player joining should not re-remind tagged-1.
    runInAction(() => {
      harness.state.teams = { LOBBY: ['self-puuid', 'tagged-1', 'other-1'] }
    })

    expect(harness.chatSend).toHaveBeenCalledTimes(1)

    // If tagged-1 leaves the custom room and rejoins the same room, remind again.
    runInAction(() => {
      harness.state.teams = { LOBBY: ['self-puuid', 'other-1'] }
      delete harness.state.savedInfo['tagged-1']
    })

    runInAction(() => {
      harness.state.teams = { LOBBY: ['self-puuid', 'other-1', 'tagged-1'] }
      harness.state.savedInfo['tagged-1'] = { tag: 'breaks custom rules' }
    })

    expect(harness.chatSend).toHaveBeenCalledTimes(2)
  })

  it('resets reminder deduplication when transitioning from custom lobby to champion select', () => {
    const harness = createHarness()
    cleanups.push(harness.dispose)

    const controller = new OngoingGameSideEffectsController(harness.context)
    controller.watch()

    runInAction(() => {
      harness.leagueClientData.chat.conversations.customGame = { id: 'custom-room-1' }
      harness.state.teams = { LOBBY: ['self-puuid', 'tagged-1'] }
      harness.state.summoner = {
        'tagged-1': { gameName: 'PlayerA', tagLine: 'KR1' }
      }
      harness.state.savedInfo = {
        'tagged-1': { tag: 'watch out' }
      }
    })

    expect(harness.chatSend).toHaveBeenCalledTimes(1)
    expect(harness.chatSend).toHaveBeenLastCalledWith(
      'custom-room-1',
      '[ongoing-game-main.taggedPlayer: PlayerA#KR1]: \nwatch out',
      'celebration'
    )

    runInAction(() => {
      harness.state.queryStage = { phase: 'champ-select', gameInfo: null }
      harness.leagueClientData.chat.conversations.championSelect = { id: 'champ-select-1' }
    })

    expect(harness.chatSend).toHaveBeenCalledTimes(2)
    expect(harness.chatSend).toHaveBeenLastCalledWith(
      'champ-select-1',
      '[ongoing-game-main.taggedPlayer: PlayerA#KR1]: \nwatch out',
      'celebration'
    )
  })

  it('does not send reminders in non-custom premade lobbies', () => {
    const harness = createHarness()
    cleanups.push(harness.dispose)

    const controller = new OngoingGameSideEffectsController(harness.context)
    controller.watch()

    runInAction(() => {
      harness.leagueClientData.lobby.lobby = { gameConfig: { isCustom: false } }
      harness.leagueClientData.chat.conversations.customGame = { id: 'party-room-1' }
      harness.state.teams = { LOBBY: ['self-puuid', 'tagged-1'] }
      harness.state.summoner = {
        'tagged-1': { gameName: 'FriendA', tagLine: '0001' }
      }
      harness.state.savedInfo = {
        'tagged-1': { tag: 'premade note' }
      }
    })

    expect(harness.chatSend).not.toHaveBeenCalled()
  })

  it('does not send into a lingering customGame conversation once in-game or in draft mode', () => {
    const harness = createHarness()
    cleanups.push(harness.dispose)

    const controller = new OngoingGameSideEffectsController(harness.context)
    controller.watch()

    runInAction(() => {
      harness.state.queryStage = { phase: 'in-game', gameInfo: null }
      harness.leagueClientData.chat.conversations.customGame = { id: 'stale-custom-room' }
      harness.state.teams = { 'TEAM-100': ['self-puuid', 'tagged-1'] }
      harness.state.summoner = {
        'tagged-1': { gameName: 'PlayerB', tagLine: 'NA1' }
      }
      harness.state.savedInfo = {
        'tagged-1': { tag: 'note' }
      }
    })

    expect(harness.chatSend).not.toHaveBeenCalled()

    runInAction(() => {
      harness.state.queryStage = { phase: 'lobby', gameInfo: null }
      harness.state.draft = {}
    })

    expect(harness.chatSend).not.toHaveBeenCalled()
  })
})
