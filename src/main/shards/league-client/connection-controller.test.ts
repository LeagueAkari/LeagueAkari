import type { UxCommandLine } from '@shared/shards/league-client-ux'
import { makeAutoObservable, observableStruct, reaction, runInAction } from 'mobx'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { LeagueClientConnectionController } from './connection-controller'
import type { LeagueClientMainContext } from './context'
import { LeagueClientSettings, LeagueClientState } from './state'

const { getPidsByNameMock } = vi.hoisted(() => ({
  getPidsByNameMock: vi.fn<(...args: any[]) => Promise<number[]>>(async () => [])
}))

vi.mock('@main/native', () => ({
  getPidsByName: getPidsByNameMock
}))

vi.mock('../league-client-ux', () => ({
  LeagueClientUxMain: {
    UX_PROCESS_NAME: 'LeagueClientUx.exe',
    CLIENT_CMD_LONG_POLL_INTERVAL: 5000,
    CLIENT_CMD_DEFAULT_POLL_INTERVAL: 2000
  }
}))

function createClient(pid: number, port: number): UxCommandLine {
  return {
    pid,
    port,
    authToken: `token-${pid}`,
    certificate: 'cert',
    region: 'TENCENT',
    rsoPlatformId: 'HN1',
    riotClientPort: port + 1000,
    riotClientAuthToken: `rc-token-${pid}`
  }
}

function createHarness(options?: { storedLastClient?: UxCommandLine | null | undefined }) {
  const disposers: Array<() => void> = []
  const settings = new LeagueClientSettings()
  const state = new LeagueClientState()
  const leagueClientUxState = makeAutoObservable(
    {
      launchedClients: [] as UxCommandLine[]
    },
    {
      launchedClients: observableStruct
    }
  )

  const storage = new Map<string, unknown>()

  if (options && 'storedLastClient' in options && options.storedLastClient !== undefined) {
    storage.set('lastConnectedClient', options.storedLastClient)
  }

  const settingService = {
    _getFromStorage: vi.fn(async (key: string) => storage.get(key)),
    _saveToStorage: vi.fn(async (key: string, value: unknown) => {
      storage.set(key, value)
    }),
    _removeFromStorage: vi.fn(async (key: string) => {
      storage.delete(key)
    })
  }

  const ipc = {
    sendEvent: vi.fn()
  }

  const logger = {
    info: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
    error: vi.fn()
  }

  const leagueClientUx = {
    state: leagueClientUxState,
    update: vi.fn(async () => {}),
    setPollInterval: vi.fn()
  }

  const context = {
    namespace: 'league-client-main',
    settings,
    state,
    settingService,
    ipc,
    logger,
    leagueClientUx,
    mobxUtils: {
      reaction: (
        expression: () => unknown,
        effect: (value: unknown, prev: unknown) => void,
        reactionOptions?: Parameters<typeof reaction>[2]
      ) => {
        const dispose = reaction(expression, effect, reactionOptions)
        disposers.push(dispose)

        return dispose
      }
    }
  } as unknown as LeagueClientMainContext

  return {
    context,
    settings,
    state,
    leagueClientUxState,
    settingService,
    ipc,
    logger,
    dispose: () => {
      for (const dispose of disposers) {
        dispose()
      }
    }
  }
}

describe('LeagueClientConnectionController', () => {
  const cleanups: Array<() => void> = []

  afterEach(() => {
    getPidsByNameMock.mockReset()
    getPidsByNameMock.mockResolvedValue([])

    while (cleanups.length) {
      cleanups.pop()?.()
    }
  })

  it('ignores missing lastConnectedClient (undefined) when UX is closed and LeagueClient is running', async () => {
    getPidsByNameMock.mockResolvedValueOnce([]).mockResolvedValueOnce([1234])

    const harness = createHarness()
    cleanups.push(harness.dispose)

    const controller = new LeagueClientConnectionController(harness.context)
    await expect(controller.start()).resolves.toBeUndefined()

    expect(harness.state.connectingClient).toBeNull()
  })

  it('clears connectingClient and stale lastConnectedClient when a non-ECONNREFUSED error occurs', async () => {
    const staleClient = createClient(1001, 50001)
    const nextClient = createClient(2002, 50002)

    getPidsByNameMock.mockResolvedValueOnce([]).mockResolvedValueOnce([1001])

    const harness = createHarness({ storedLastClient: staleClient })
    cleanups.push(harness.dispose)

    const controller = new LeagueClientConnectionController(harness.context)
    const connectSpy = vi
      .spyOn(controller as any, '_connectToLcu')
      .mockRejectedValueOnce(new Error('WebSocket unexpected response: 403 Forbidden'))
      .mockImplementationOnce(async (cmd) => {
        harness.state.setConnected(cmd as UxCommandLine)
      })

    await controller.start()

    await vi.waitFor(() => {
      expect(connectSpy).toHaveBeenCalledTimes(1)
      expect(harness.state.connectingClient).toBeNull()
    })

    expect(harness.settingService._removeFromStorage).toHaveBeenCalledWith('lastConnectedClient')
    expect(harness.ipc.sendEvent).toHaveBeenCalledWith(
      'league-client-main',
      'error-connecting',
      'WebSocket unexpected response: 403 Forbidden'
    )

    // After switching accounts, a new client launching should auto-connect cleanly.
    runInAction(() => {
      harness.leagueClientUxState.launchedClients = [nextClient]
    })

    await vi.waitFor(() => {
      expect(connectSpy).toHaveBeenCalledTimes(2)
      expect(harness.state.connectionState).toBe('connected')
      expect(harness.state.auth?.pid).toBe(2002)
    })
  })

  it('keeps trying the newly launched client if it replaces an in-flight failed resume attempt', async () => {
    const staleClient = createClient(1001, 50001)
    const freshClient = createClient(3003, 50003)

    getPidsByNameMock.mockResolvedValueOnce([]).mockResolvedValueOnce([1001])

    const harness = createHarness({ storedLastClient: staleClient })
    cleanups.push(harness.dispose)

    let rejectResume!: (error: Error) => void
    const resumePromise = new Promise<void>((_, reject) => {
      rejectResume = reject
    })

    const controller = new LeagueClientConnectionController(harness.context)
    const connectSpy = vi
      .spyOn(controller as any, '_connectToLcu')
      .mockImplementationOnce(() => resumePromise)
      .mockImplementationOnce(async (cmd) => {
        harness.state.setConnected(cmd as UxCommandLine)
      })

    await controller.start()

    await vi.waitFor(() => {
      expect(connectSpy).toHaveBeenCalledTimes(1)
    })

    // While the stale resume attempt is still pending, the new client launches.
    runInAction(() => {
      harness.leagueClientUxState.launchedClients = [freshClient]
    })

    rejectResume(new Error('WebSocket unexpected response: 403 Forbidden'))

    await vi.waitFor(() => {
      expect(connectSpy).toHaveBeenCalledTimes(2)
      expect(harness.state.connectionState).toBe('connected')
      expect(harness.state.auth?.pid).toBe(3003)
    })
  })

  it('resets stale resume flags on manual non-force connect and switches to the newer target if the old attempt resolves', async () => {
    const staleClient = createClient(1001, 50001)
    const manualClient = createClient(4004, 50004)

    getPidsByNameMock.mockResolvedValueOnce([]).mockResolvedValueOnce([1001])

    const harness = createHarness({ storedLastClient: staleClient })
    cleanups.push(harness.dispose)

    let resolveResume!: () => void
    const resumePromise = new Promise<void>((resolve) => {
      resolveResume = resolve
    })

    const controller = new LeagueClientConnectionController(harness.context)
    const connectSpy = vi
      .spyOn(controller as any, '_connectToLcu')
      .mockImplementationOnce(async (cmd) => {
        await resumePromise
        harness.state.setConnected(cmd as UxCommandLine)
      })
      .mockImplementationOnce(async (cmd) => {
        harness.state.setConnected(cmd as UxCommandLine)
      })

    await controller.start()

    await vi.waitFor(() => {
      expect(connectSpy).toHaveBeenCalledTimes(1)
    })

    runInAction(() => {
      harness.leagueClientUxState.launchedClients = [staleClient, manualClient]
    })

    // User manually selects manualClient while the initial resume attempt is still in flight.
    await controller.connect(manualClient)
    expect((controller as any)._shouldHaveOneAttempt).toBe(false)
    expect((controller as any)._isResumingLastConnectedClient).toBe(false)

    // Even if the stale attempt finishes, the loop tears it down and connects to manualClient.
    resolveResume()

    await vi.waitFor(() => {
      expect(connectSpy).toHaveBeenCalledTimes(2)
      expect(harness.state.connectionState).toBe('connected')
      expect(harness.state.auth?.pid).toBe(4004)
      expect(harness.state.connectingClient).toBeNull()
    })
  })
})
