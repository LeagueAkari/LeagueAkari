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
import { AutoGameflowPositionPreferencesController } from './position-preferences-controller'

interface TestLobbyState {
  partyId: string
  gameConfig: {
    queueId: number
    showPositionSelector: boolean
    showQuickPlaySlotSelection: boolean
    isCustom: boolean
  }
  localMember: {
    firstPositionPreference: string
    secondPositionPreference: string
  }
}

function createLobby(overrides?: {
  partyId?: string
  queueId?: number
  showPositionSelector?: boolean
  showQuickPlaySlotSelection?: boolean
  isCustom?: boolean
  firstPositionPreference?: string
  secondPositionPreference?: string
}): TestLobbyState {
  return {
    partyId: overrides?.partyId ?? 'party-1',
    gameConfig: {
      queueId: overrides?.queueId ?? 420,
      showPositionSelector: overrides?.showPositionSelector ?? true,
      showQuickPlaySlotSelection: overrides?.showQuickPlaySlotSelection ?? false,
      isCustom: overrides?.isCustom ?? false
    },
    localMember: {
      firstPositionPreference: overrides?.firstPositionPreference ?? 'UNSELECTED',
      secondPositionPreference: overrides?.secondPositionPreference ?? 'UNSELECTED'
    }
  }
}

function createTestContext(overrides?: {
  enabled?: boolean
  preferences?: AutoPositionPreferences
  phase?: string | null
  lobby?: TestLobbyState | null
}) {
  const disposers: Array<() => void> = []
  const setPositionPreferences = vi.fn().mockResolvedValue(undefined)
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
      autoSelectPositionEnabled: overrides?.enabled ?? true,
      autoPositionPreferences: overrides?.preferences ?? defaultPreferences
    },
    {
      autoPositionPreferences: observableStruct
    }
  )

  const leagueClientData = makeAutoObservable(
    {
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
    leagueClient: {
      data: leagueClientData,
      api: {
        lobby: {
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
  it('resolves supported position selector queue ids', () => {
    expect(resolveLobbyPositionPreferenceQueueKey(420)).toBe('rankedSolo')
    expect(resolveLobbyPositionPreferenceQueueKey(440)).toBe('rankedFlex')
    expect(resolveLobbyPositionPreferenceQueueKey(400)).toBe('normalDraft')
    expect(resolveLobbyPositionPreferenceQueueKey(450)).toBeNull()
    expect(resolveLobbyPositionPreferenceQueueKey(490)).toBeNull()
  })

  it('resolves wire payloads including FILL and rejects duplicate lanes', () => {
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
        firstPreference: 'TOP',
        secondPreference: 'TOP'
      })
    ).toBeNull()
  })

  it('swaps conflicting primary and secondary lanes cleanly', () => {
    expect(
      updateAutoPositionPreferencePair(
        { enabled: true, firstPreference: 'JUNGLE', secondPreference: 'TOP' },
        'firstPreference',
        'TOP'
      )
    ).toEqual({
      enabled: true,
      firstPreference: 'TOP',
      secondPreference: 'JUNGLE'
    })

    expect(
      updateAutoPositionPreferencePair(
        { enabled: true, firstPreference: 'JUNGLE', secondPreference: 'TOP' },
        'secondPreference',
        'JUNGLE'
      )
    ).toEqual({
      enabled: true,
      firstPreference: 'TOP',
      secondPreference: 'JUNGLE'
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

  it('does not overwrite manual position changes in the same lobby', () => {
    const harness = createTestContext({
      lobby: createLobby({ partyId: 'party-1', queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    // Simulate user manually switching from JUNGLE/TOP to BOTTOM/TOP
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)

    // Simulate starting matchmaking and cancelling back to the same lobby
    runInAction(() => {
      harness.leagueClientData.gameflow.phase = 'Matchmaking'
    })
    runInAction(() => {
      harness.leagueClientData.gameflow.phase = 'Lobby'
    })

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
  })

  it('applies new queue preferences when switching from Ranked Solo to Ranked Flex in the same party', () => {
    const harness = createTestContext({
      lobby: createLobby({ partyId: 'party-1', queueId: 420 })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).toHaveBeenCalledTimes(1)
    expect(harness.setPositionPreferences).toHaveBeenLastCalledWith('JUNGLE', 'TOP')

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

  it('skips sending when localMember already has matching preferences and still respects manual edits', () => {
    const harness = createTestContext({
      lobby: createLobby({
        partyId: 'party-1',
        queueId: 420,
        firstPositionPreference: 'JUNGLE',
        secondPositionPreference: 'TOP'
      })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).not.toHaveBeenCalled()

    // User then changes position manually in the same lobby
    runInAction(() => {
      harness.leagueClientData.lobby.lobby = createLobby({
        partyId: 'party-1',
        queueId: 420,
        firstPositionPreference: 'BOTTOM',
        secondPositionPreference: 'TOP'
      })
    })

    expect(harness.setPositionPreferences).not.toHaveBeenCalled()
  })

  it('skips sending when FILL is already selected on localMember', () => {
    const harness = createTestContext({
      lobby: createLobby({
        partyId: 'party-1',
        queueId: 440,
        firstPositionPreference: 'FILL',
        secondPositionPreference: 'UNSELECTED'
      })
    })
    cleanups.push(harness.dispose)

    const controller = new AutoGameflowPositionPreferencesController(harness.context)
    controller.watch()

    expect(harness.setPositionPreferences).not.toHaveBeenCalled()
  })

  it('skips ineligible lobbies and disabled settings or rules', () => {
    const cases = [
      { enabled: false, lobby: createLobby({ queueId: 420 }) },
      { enabled: true, phase: 'Matchmaking', lobby: createLobby({ queueId: 420 }) },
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
  })
})
