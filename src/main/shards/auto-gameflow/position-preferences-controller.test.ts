import {
  type AutoPositionPreferences,
  createDefaultAutoPositionPreferences,
  resolveLobbyPositionPreferencePayload,
  resolveLobbyPositionPreferenceQueueKey,
  updateAutoPositionPreferencePair
} from '@shared/shards/auto-gameflow'
import { makeAutoObservable, observableStruct, reaction, runInAction } from 'mobx'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AutoGameflowMainContext } from './context'
import { AutoGameflowMatchmakingController } from './matchmaking-controller'
import { AutoGameflowPositionPreferencesController } from './position-preferences-controller'

vi.mock('@main/i18n', () => ({ i18next: { t: (key: string) => key } }))

interface TestLobbyState {
  partyId: string
  gameConfig: {
    queueId: number
    showPositionSelector: boolean
    showQuickPlaySlotSelection: boolean
    isCustom: boolean
  }
  localMember?: {
    puuid: string
    firstPositionPreference: string
    secondPositionPreference: string
  }
}

function createLobby(overrides?: {
  partyId?: string
  puuid?: string
  queueId?: number
  showPositionSelector?: boolean
  showQuickPlaySlotSelection?: boolean
  isCustom?: boolean
  firstPositionPreference?: string
  secondPositionPreference?: string
  omitLocalMember?: boolean
}): TestLobbyState {
  return {
    partyId: overrides?.partyId !== undefined ? overrides.partyId : 'party-1',
    gameConfig: {
      queueId: overrides?.queueId ?? 420,
      showPositionSelector: overrides?.showPositionSelector ?? true,
      showQuickPlaySlotSelection: overrides?.showQuickPlaySlotSelection ?? false,
      isCustom: overrides?.isCustom ?? false
    },
    localMember: overrides?.omitLocalMember
      ? undefined
      : {
          puuid: overrides?.puuid ?? 'player-1',
          firstPositionPreference: overrides?.firstPositionPreference ?? 'UNSELECTED',
          secondPositionPreference: overrides?.secondPositionPreference ?? 'UNSELECTED'
        }
  }
}

function createTestContext(overrides?: {
  connected?: boolean
  enabled?: boolean
  preferences?: AutoPositionPreferences
  phase?: string | null
  lobby?: TestLobbyState | null
}) {
  const disposers: Array<() => void> = []
  const setPositionPreferences = vi.fn().mockResolvedValue(undefined)
  const searchMatch = vi.fn().mockResolvedValue(undefined)
  const info = vi.fn()
  const warn = vi.fn()
  const debug = vi.fn()

  const defaultPreferences = createDefaultAutoPositionPreferences()
  defaultPreferences.rankedSolo = {
    enabled: true,
    firstPreference: 'JUNGLE',
    secondPreference: 'TOP'
  }
  defaultPreferences.rankedFlex = {
    enabled: true,
    firstPreference: 'FILL',
    secondPreference: 'FILL'
  }

  const settings = makeAutoObservable(
    {
      autoMatchmakingEnabled: true,
      autoMatchmakingDelaySeconds: 0,
      autoSelectPositionEnabled: overrides?.enabled ?? true,
      autoPositionPreferences: overrides?.preferences ?? defaultPreferences
    },
    {
      autoPositionPreferences: observableStruct
    }
  )

  const connection = makeAutoObservable({ isConnected: overrides?.connected ?? true })
  const leagueClientData = makeAutoObservable(
    {
      chat: { conversations: {} },
      matchmaking: { search: null },
      gameflow: {
        phase: overrides?.phase !== undefined ? overrides.phase : 'Lobby'
      },
      lobby: {
        lobby: overrides?.lobby !== undefined ? overrides.lobby : createLobby()
      }
    },
    {}
  )

  const context = {
    state: {
      activityStartStatus: 'can-start-activity',
      setSearchMatchAt: vi.fn(),
      clearAutoSearchMatch: vi.fn()
    },
    leagueClient: {
      state: connection,
      data: leagueClientData,
      api: {
        lobby: {
          searchMatch,
          setPositionPreferences
        }
      }
    },
    logger: {
      info,
      warn,
      debug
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
    connection,
    searchMatch,
    setPositionPreferences,
    info,
    warn,
    debug,
    settings,
    leagueClientData,
    dispose: () => {
      for (const dispose of disposers) {
        dispose()
      }
    }
  }
}

describe('lobby position preference helpers', () => {
  it('creates independent default preference objects with ranked queues enabled and normalDraft disabled', () => {
    const first = createDefaultAutoPositionPreferences()
    const second = createDefaultAutoPositionPreferences()

    expect(first).toEqual({
      rankedSolo: { enabled: true, firstPreference: 'FILL', secondPreference: 'FILL' },
      rankedFlex: { enabled: true, firstPreference: 'FILL', secondPreference: 'FILL' },
      normalDraft: { enabled: false, firstPreference: 'FILL', secondPreference: 'FILL' }
    })

    first.rankedSolo.firstPreference = 'JUNGLE'
    expect(second.rankedSolo.firstPreference).toBe('FILL')
  })

  it('resolves supported position selector queue ids and rejects unsupported queues', () => {
    expect(resolveLobbyPositionPreferenceQueueKey(420)).toBe('rankedSolo')
    expect(resolveLobbyPositionPreferenceQueueKey(440)).toBe('rankedFlex')
    expect(resolveLobbyPositionPreferenceQueueKey(400)).toBe('normalDraft')

    for (const unsupportedQueueId of [0, -1, 430, 450, 480, 490, 900, 1700]) {
      expect(resolveLobbyPositionPreferenceQueueKey(unsupportedQueueId)).toBeNull()
    }
  })

  it('resolves wire payloads including FILL and rejects all duplicate non-FILL lanes', () => {
    expect(
      resolveLobbyPositionPreferencePayload({
        firstPreference: 'JUNGLE',
        secondPreference: 'TOP'
      })
    ).toEqual({
      firstPreference: 'JUNGLE',
      secondPreference: 'TOP'
    })

    expect(
      resolveLobbyPositionPreferencePayload({
        firstPreference: 'JUNGLE',
        secondPreference: 'FILL'
      })
    ).toEqual({
      firstPreference: 'JUNGLE',
      secondPreference: 'FILL'
    })

    expect(
      resolveLobbyPositionPreferencePayload({
        firstPreference: 'FILL',
        secondPreference: 'TOP'
      })
    ).toEqual({
      firstPreference: 'FILL',
      secondPreference: 'UNSELECTED'
    })

    expect(
      resolveLobbyPositionPreferencePayload({
        firstPreference: 'FILL',
        secondPreference: 'FILL'
      })
    ).toEqual({
      firstPreference: 'FILL',
      secondPreference: 'UNSELECTED'
    })

    for (const lane of ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const) {
      expect(
        resolveLobbyPositionPreferencePayload({
          firstPreference: lane,
          secondPreference: lane
        })
      ).toBeNull()
    }
  })

  it('swaps conflicting primary and secondary lanes cleanly without mutating the input', () => {
    const initial = {
      enabled: true,
      firstPreference: 'JUNGLE' as const,
      secondPreference: 'TOP' as const
    }

    expect(updateAutoPositionPreferencePair(initial, 'firstPreference', 'TOP')).toEqual({
      enabled: true,
      firstPreference: 'TOP',
      secondPreference: 'JUNGLE'
    })
    expect(initial).toEqual({
      enabled: true,
      firstPreference: 'JUNGLE',
      secondPreference: 'TOP'
    })

    expect(updateAutoPositionPreferencePair(initial, 'secondPreference', 'JUNGLE')).toEqual({
      enabled: true,
      firstPreference: 'TOP',
      secondPreference: 'JUNGLE'
    })

    expect(updateAutoPositionPreferencePair(initial, 'firstPreference', 'FILL')).toEqual({
      enabled: true,
      firstPreference: 'FILL',
      secondPreference: 'TOP'
    })

    expect(
      updateAutoPositionPreferencePair(
        { enabled: true, firstPreference: 'FILL', secondPreference: 'TOP' },
        'firstPreference',
        'TOP'
      )
    ).toEqual({
      enabled: true,
      firstPreference: 'TOP',
      secondPreference: 'FILL'
    })

    expect(
      updateAutoPositionPreferencePair(
        { enabled: true, firstPreference: 'FILL', secondPreference: 'FILL' },
        'firstPreference',
        'JUNGLE'
      )
    ).toEqual({
      enabled: true,
      firstPreference: 'JUNGLE',
      secondPreference: 'FILL'
    })

    expect(
      updateAutoPositionPreferencePair(
        { enabled: true, firstPreference: 'TOP', secondPreference: 'TOP' },
        'firstPreference',
        'TOP'
      )
    ).toEqual({
      enabled: true,
      firstPreference: 'TOP',
      secondPreference: 'FILL'
    })

    expect(
      updateAutoPositionPreferencePair(
        { enabled: true, firstPreference: 'TOP', secondPreference: 'TOP' },
        'secondPreference',
        'TOP'
      )
    ).toEqual({
      enabled: true,
      firstPreference: 'FILL',
      secondPreference: 'TOP'
    })
  })
})

describe('AutoGameflowPositionPreferencesController', () => {
  const cleanups: Array<() => void> = []

  afterEach(() => {
    while (cleanups.length) {
      cleanups.pop()?.()
    }
  })

  it('applies Ranked Solo preferences upon entering a lobby', () => {
    const harness = createTestContext({
      lobby: createLobby({ queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harness.setPositionPreferences).toHaveBeenCalledWith('JUNGLE', 'TOP')
  })

  it('sends UNSELECTED as secondary preference when Ranked Flex primary is FILL', () => {
    const harness = createTestContext({
      lobby: createLobby({ queueId: 440 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harness.setPositionPreferences).toHaveBeenCalledWith('FILL', 'UNSELECTED')
  })

  it('applies Normal Draft (400) preferences when explicitly enabled', () => {
    const preferences = createDefaultAutoPositionPreferences()
    preferences.normalDraft = {
      enabled: true,
      firstPreference: 'MIDDLE',
      secondPreference: 'UTILITY'
    }

    const harness = createTestContext({
      preferences,
      lobby: createLobby({ queueId: 400 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harness.setPositionPreferences).toHaveBeenCalledWith('MIDDLE', 'UTILITY')
  })

  it('waits until both Lobby phase and lobby payload with localMember are ready', () => {
    // Ordering 1: Lobby phase first, then lobby without localMember, then full lobby
    const harnessA = createTestContext({
      phase: 'Lobby',
      lobby: null
    })
    cleanups.push(harnessA.dispose)

    const controllerA = new AutoGameflowPositionPreferencesController(harnessA.context)
    controllerA.watch()

    expect(harnessA.setPositionPreferences).not.toHaveBeenCalled()

    runInAction(() => {
      harnessA.leagueClientData.lobby.lobby = createLobby({
        queueId: 420,
        omitLocalMember: true
      })
    })
    expect(harnessA.setPositionPreferences).not.toHaveBeenCalled()

    runInAction(() => {
      harnessA.leagueClientData.lobby.lobby = createLobby({ queueId: 420 })
    })
    expect(harnessA.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harnessA.setPositionPreferences).toHaveBeenCalledWith('JUNGLE', 'TOP')

    // Ordering 2: lobby arrives while phase is still None, then phase switches to Lobby
    const harnessB = createTestContext({
      phase: 'None',
      lobby: createLobby({ queueId: 420 })
    })
    cleanups.push(harnessB.dispose)

    const controllerB = new AutoGameflowPositionPreferencesController(harnessB.context)
    controllerB.watch()

    expect(harnessB.setPositionPreferences).not.toHaveBeenCalled()

    runInAction(() => {
      harnessB.leagueClientData.gameflow.phase = 'Lobby'
    })
    expect(harnessB.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harnessB.setPositionPreferences).toHaveBeenCalledWith('JUNGLE', 'TOP')
  })

  it('never overwrites manual position changes in the same lobby, including after matchmaking cancel or champ-select dodge', () => {
    const harness = createTestContext({
      lobby: createLobby({ partyId: 'party-1', queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    // User manually changes JUNGLE/TOP -> BOTTOM/TOP
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    // Matchmaking -> cancel back to Lobby
    runInAction(() => {
      harness.leagueClientData.gameflow.phase = 'Matchmaking'
    })
    runInAction(() => {
      harness.leagueClientData.gameflow.phase = 'Lobby'
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    // Matchmaking -> ReadyCheck -> ChampSelect -> someone dodges back to the same Lobby
    for (const nextPhase of ['Matchmaking', 'ReadyCheck', 'ChampSelect', 'Lobby']) {
      runInAction(() => {
        harness.leagueClientData.gameflow.phase = nextPhase
      })
    }
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
  })

  it('waits for the HTTP connection even if the lobby and phase arrived first', () => {
    const harness = createTestContext({ connected: false })
    cleanups.push(harness.dispose)

    new AutoGameflowPositionPreferencesController(harness.context).watch()
    expect(harness.setPositionPreferences).not.toHaveBeenCalled()

    runInAction(() => {
      harness.connection.isConnected = true
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledExactlyOnceWith('JUNGLE', 'TOP')
  })

  it('preserves manual changes across a reconnect but distinguishes a different player or a real exit', () => {
    const harness = createTestContext()
    cleanups.push(harness.dispose)
    const { connection, leagueClientData, setPositionPreferences } = harness
    new AutoGameflowPositionPreferencesController(harness.context).watch()

    const manual = createLobby({
      firstPositionPreference: 'MIDDLE',
      secondPositionPreference: 'BOTTOM'
    })
    runInAction(() => {
      leagueClientData.lobby.lobby = manual
    })
    runInAction(() => {
      connection.isConnected = false
      leagueClientData.gameflow.phase = null
      leagueClientData.lobby.lobby = null
    })
    runInAction(() => {
      connection.isConnected = true
    })
    runInAction(() => {
      leagueClientData.gameflow.phase = 'Lobby'
    })
    runInAction(() => {
      leagueClientData.lobby.lobby = manual
    })
    expect(setPositionPreferences).toHaveBeenCalledTimes(1)

    runInAction(() => {
      leagueClientData.lobby.lobby = null
    })
    runInAction(() => {
      leagueClientData.lobby.lobby = manual
    })
    expect(setPositionPreferences).toHaveBeenCalledTimes(2)

    runInAction(() => {
      leagueClientData.lobby.lobby = createLobby({ puuid: 'player-2' })
    })
    expect(setPositionPreferences).toHaveBeenCalledTimes(3)
  })

  it.each([true, false])(
    'keeps the entry decision across queue toggles and cancels (enabled at entry: %s)',
    (enabled) => {
      const preferences = createDefaultAutoPositionPreferences()
      preferences.rankedSolo.enabled = enabled
      const harness = createTestContext({ preferences })
      cleanups.push(harness.dispose)
      const { settings, leagueClientData } = harness
      new AutoGameflowPositionPreferencesController(harness.context).watch()

      const cancelMatchmaking = () => {
        runInAction(() => {
          leagueClientData.gameflow.phase = 'Matchmaking'
        })
        runInAction(() => {
          leagueClientData.gameflow.phase = 'Lobby'
        })
      }

      runInAction(() => {
        leagueClientData.lobby.lobby = createLobby({
          firstPositionPreference: 'MIDDLE',
          secondPositionPreference: 'BOTTOM'
        })
        settings.autoPositionPreferences = {
          ...preferences,
          rankedSolo: { ...preferences.rankedSolo, enabled: false }
        }
      })
      cancelMatchmaking()
      runInAction(() => {
        settings.autoPositionPreferences = {
          ...preferences,
          rankedSolo: { ...preferences.rankedSolo, enabled: true }
        }
      })
      cancelMatchmaking()
      expect(harness.setPositionPreferences).toHaveBeenCalledTimes(enabled ? 1 : 0)
    }
  )

  it('waits for the current lobby selection before starting zero-delay matchmaking', async () => {
    vi.useFakeTimers()
    cleanups.push(() => vi.useRealTimers())
    const harness = createTestContext({ phase: null })
    cleanups.push(harness.dispose)
    const first = Promise.withResolvers<void>()
    const second = Promise.withResolvers<void>()
    harness.setPositionPreferences
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)

    const positions = new AutoGameflowPositionPreferencesController(harness.context)
    positions.watch()
    new AutoGameflowMatchmakingController(harness.context, positions).watch()
    await vi.advanceTimersByTimeAsync(0)
    expect(harness.searchMatch).not.toHaveBeenCalled()

    runInAction(() => {
      harness.leagueClientData.gameflow.phase = 'Lobby'
    })
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({ partyId: 'party-2' })
    })
    first.resolve()
    await first.promise
    await vi.advanceTimersByTimeAsync(0)
    expect(harness.searchMatch).not.toHaveBeenCalled()

    second.resolve()
    await second.promise
    await vi.advanceTimersByTimeAsync(0)
    expect(harness.searchMatch).toHaveBeenCalledTimes(1)
  })

  it('keeps an in-flight write ahead of matchmaking even if the master toggle is turned off', async () => {
    const harness = createTestContext()
    cleanups.push(harness.dispose)
    const write = Promise.withResolvers<void>()
    harness.setPositionPreferences.mockReturnValueOnce(write.promise)
    const positions = new AutoGameflowPositionPreferencesController(harness.context)
    positions.watch()

    runInAction(() => {
      harness.settings.autoSelectPositionEnabled = false
    })
    expect(positions.readyForMatchmaking).toBe(false)

    write.resolve()
    await write.promise
    expect(positions.readyForMatchmaking).toBe(true)
  })

  it('applies new queue preferences when switching modes inside the same party', () => {
    const harness = createTestContext({
      lobby: createLobby({ partyId: 'party-1', queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harness.setPositionPreferences).toHaveBeenLastCalledWith('JUNGLE', 'TOP')

    // Switch 420 -> 440
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 440,
        firstPositionPreference: 'JUNGLE',
        secondPositionPreference: 'TOP'
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(2)
    expect(harness.setPositionPreferences).toHaveBeenLastCalledWith('FILL', 'UNSELECTED')

    // Switch 440 -> ARAM (450, no position selector) -> back to 420
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 450,
        showPositionSelector: false
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(2)

    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(3)
    expect(harness.setPositionPreferences).toHaveBeenLastCalledWith('JUNGLE', 'TOP')

    // Switch 420 -> disabled queue (400) -> back to 420
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 400
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(3)

    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(4)
  })

  it('applies again after leaving a lobby or finishing a match and returning to lobby', () => {
    const harness = createTestContext({
      lobby: createLobby({ partyId: 'party-1', queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    // Leave lobby and enter a new one
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = null
    })
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-2',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(2)

    // Play a match and return to lobby with the same partyId
    runInAction(() => {
      harness.leagueClientData.gameflow.phase = 'InProgress'
    })
    runInAction(() => {
      harness.leagueClientData.gameflow.phase = 'Lobby'
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-2',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(3)
  })

  it('applies when enabling the master toggle in a lobby, and does not overwrite on mid-lobby preference edits', () => {
    const harness = createTestContext({
      enabled: false,
      lobby: createLobby({ partyId: 'party-1', queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).not.toHaveBeenCalled()

    // Turning master toggle on applies once for the current lobby
    runInAction(() => {
      harness.settings.autoSelectPositionEnabled = true
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harness.setPositionPreferences).toHaveBeenLastCalledWith('JUNGLE', 'TOP')

    // Editing configured positions while already applied in this lobby does not re-fire
    runInAction(() => {
      harness.settings.autoPositionPreferences = {
        ...harness.settings.autoPositionPreferences,
        rankedSolo: {
          enabled: true,
          firstPreference: 'MIDDLE',
          secondPreference: 'BOTTOM'
        }
      }
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    // Turning off then back on resets the session guard and applies the latest config
    runInAction(() => {
      harness.settings.autoSelectPositionEnabled = false
    })
    runInAction(() => {
      harness.settings.autoSelectPositionEnabled = true
    })
    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(2)
    expect(harness.setPositionPreferences).toHaveBeenLastCalledWith('MIDDLE', 'BOTTOM')
  })

  it('skips sending when localMember already matches preferences (case-insensitive & FILL variants) and still preserves later manual edits', () => {
    const matchingCases = [
      {
        queueId: 420,
        firstPositionPreference: 'JUNGLE',
        secondPositionPreference: 'TOP'
      },
      {
        queueId: 420,
        firstPositionPreference: 'jungle',
        secondPositionPreference: 'top'
      },
      {
        queueId: 440,
        firstPositionPreference: 'FILL',
        secondPositionPreference: 'UNSELECTED'
      },
      {
        queueId: 440,
        firstPositionPreference: 'FILL',
        secondPositionPreference: ''
      },
      {
        queueId: 440,
        firstPositionPreference: 'fill',
        secondPositionPreference: 'fill'
      }
    ]

    for (const testCase of matchingCases) {
      const harness = createTestContext({
        lobby: createLobby({
          partyId: 'party-1',
          ...testCase
        })
      })
      cleanups.push(harness.dispose)

      const controller = new AutoGameflowPositionPreferencesController(harness.context)
      controller.watch()

      expect(harness.setPositionPreferences).not.toHaveBeenCalled()

      // Subsequent manual edit in the same lobby is still not overwritten
      runInAction(() => {
        harness.leagueClientData.lobby.lobby = createLobby({
          partyId: 'party-1',
          queueId: testCase.queueId,
          firstPositionPreference: 'BOTTOM',
          secondPositionPreference: 'UTILITY'
        })
      })

      expect(harness.setPositionPreferences).not.toHaveBeenCalled()
    }
  })

  it('handles an empty partyId cleanly and still enforces one-shot deduplication', () => {
    const harness = createTestContext({
      lobby: createLobby({ partyId: '', queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: '',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
  })

  it('skips ineligible lobbies and disabled settings or rules', () => {
    const cases = [
      { enabled: false, lobby: createLobby({ queueId: 420 }) },
      { enabled: true, phase: null, lobby: createLobby({ queueId: 420 }) },
      { enabled: true, phase: 'None', lobby: createLobby({ queueId: 420 }) },
      { enabled: true, phase: 'Matchmaking', lobby: createLobby({ queueId: 420 }) },
      { enabled: true, phase: 'ChampSelect', lobby: createLobby({ queueId: 420 }) },
      { enabled: true, lobby: createLobby({ queueId: 400 }) }, // normalDraft disabled by default
      { enabled: true, lobby: createLobby({ queueId: 450 }) }, // ARAM unsupported
      { enabled: true, lobby: createLobby({ queueId: 420, showPositionSelector: false }) },
      { enabled: true, lobby: createLobby({ queueId: 420, showQuickPlaySlotSelection: true }) },
      { enabled: true, lobby: createLobby({ queueId: 420, isCustom: true }) }
    ]

    for (const testCase of cases) {
      const harness = createTestContext(testCase)
      cleanups.push(harness.dispose)

      const controller = new AutoGameflowPositionPreferencesController(harness.context)
      controller.watch()

      expect(harness.setPositionPreferences).not.toHaveBeenCalled()
    }
  })

  it('warns and skips when a stored rule has duplicate non-FILL positions', () => {
    const preferences = createDefaultAutoPositionPreferences()
    preferences.rankedSolo = {
      enabled: true,
      firstPreference: 'TOP',
      secondPreference: 'TOP'
    }

    const harness = createTestContext({
      preferences,
      lobby: createLobby({ queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).not.toHaveBeenCalled()
    expect(harness.warn).toHaveBeenCalledTimes(1)
  })

  it('logs a warning if setPositionPreferences rejects', async () => {
    const harness = createTestContext({
      lobby: createLobby({ queueId: 420 })
    })
    harness.setPositionPreferences.mockRejectedValueOnce(new Error('LCU unavailable'))
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    await Promise.resolve()
    await Promise.resolve()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harness.warn).toHaveBeenCalledTimes(1)
    expect(controller.readyForMatchmaking).toBe(false)
  })
})
