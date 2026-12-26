import { BrowserWindow } from 'electron'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AkariBaseWindowConfig, BaseAkariWindow, isBlankPaintBitmap } from './base-akari-window'

vi.mock('@electron-toolkit/utils', () => ({
  is: { dev: false }
}))

vi.mock('@main/i18n', () => ({
  i18next: { t: (key: string) => key }
}))

vi.mock('electron', () => ({
  BrowserWindow: vi.fn(),
  app: { getPath: vi.fn(), on: vi.fn() },
  dialog: { showMessageBox: vi.fn() },
  shell: { openExternal: vi.fn() }
}))

vi.mock('./window-position-service', () => ({
  repositionWindowIfInvisible: vi.fn()
}))

function createContext() {
  const logger = {
    debug: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn()
  }

  return {
    namespace: 'window-manager-main',
    loggerFactory: {
      create: vi.fn(() => logger)
    },
    settingFactory: {
      register: vi.fn(() => ({
        applyToState: vi.fn(),
        set: vi.fn(),
        _getFromStorage: vi.fn(),
        _saveToStorage: vi.fn()
      }))
    },
    appCommon: {},
    ipc: { onCall: vi.fn() },
    mobxUtils: { reaction: vi.fn(), propSync: vi.fn() },
    leagueClient: {},
    gameClient: {},
    windowManager: {},
    protocol: { registerPartition: vi.fn() },
    shared: { global: { platform: 'win32', isReadyToQuit: false } },
    keyboardShortcuts: {},
    logger
  }
}

class TestAkariWindow extends BaseAkariWindow<any, any> {
  constructor(
    context: ReturnType<typeof createContext>,
    stateShow: boolean,
    config: Partial<AkariBaseWindowConfig<any>> = {},
    suffix = 'test-window'
  ) {
    super(
      context as any,
      suffix,
      {
        status: 'normal',
        focus: 'blurred',
        ready: true,
        show: stateShow,
        trackedBounds: null
      },
      { pinned: false, opacity: 1 },
      {
        baseWidth: 320,
        baseHeight: 240,
        minWidth: 320,
        minHeight: 240,
        htmlEntry: 'test.html',
        ...config
      }
    )
  }

  handleNativeClose(event: { preventDefault: () => void }) {
    this.handleClose(event as any)
  }

  attachWindow(window: Record<string, unknown>) {
    this._window = window as any
  }

  initializedWindows: unknown[] = []

  protected override _initializeNativeWindow(window: any) {
    this.initializedWindows.push(window)
  }

  recover(reason = 'test') {
    ;(this as any)._reloadForRecovery(reason)
  }

  recreate() {
    ;(this as any)._recreateWindowForRecovery('test')
  }

  noteBlank(detail: string) {
    ;(this as any)._noteBlankPaint('test', detail)
  }

  async checkBlank() {
    await (this as any)._checkBlank('test')
  }
}

function createNativeWindow(options: { visible: boolean; minimized?: boolean }) {
  let visible = options.visible
  return {
    isMinimized: vi.fn(() => options.minimized ?? false),
    isVisible: vi.fn(() => visible),
    show: vi.fn(() => {
      visible = true
    }),
    showInactive: vi.fn(() => {
      visible = true
    }),
    hide: vi.fn(() => {
      visible = false
    }),
    restore: vi.fn(),
    focus: vi.fn()
  }
}

describe('BaseAkariWindow visibility recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([false, true])(
    'preserves the close-versus-hide contract (trueClose: %s)',
    (trueClose) => {
      const window = new TestAkariWindow(createContext(), true)
      const event = { preventDefault: vi.fn() }
      const nativeWindow = {
        ...createNativeWindow({ visible: true }),
        close: vi.fn(() => {
          window.handleNativeClose(event)
        })
      }
      window.attachWindow(nativeWindow)

      window.close(trueClose)

      expect(nativeWindow.close).toHaveBeenCalledOnce()

      if (trueClose) {
        expect(event.preventDefault).not.toHaveBeenCalled()
        expect(nativeWindow.hide).not.toHaveBeenCalled()
      } else {
        expect(event.preventDefault).toHaveBeenCalledOnce()
        expect(nativeWindow.hide).toHaveBeenCalledOnce()
      }
    }
  )

  it('reissues show when public state is hidden but the native window reports visible', () => {
    const context = createContext()
    const akariWindow = new TestAkariWindow(context, false)
    const nativeWindow = createNativeWindow({ visible: true })
    akariWindow.attachWindow(nativeWindow)

    akariWindow.showOrRestore()

    expect(nativeWindow.show).toHaveBeenCalledOnce()
    expect(akariWindow.state.show).toBe(true)
    expect(context.logger.warn).toHaveBeenCalledOnce()
  })

  it('reissues show when public state is visible but the native window reports hidden', () => {
    const context = createContext()
    const akariWindow = new TestAkariWindow(context, true)
    const nativeWindow = createNativeWindow({ visible: false })
    akariWindow.attachWindow(nativeWindow)

    akariWindow.show()

    expect(nativeWindow.show).toHaveBeenCalledOnce()
    expect(akariWindow.state.show).toBe(true)
    expect(context.logger.warn).toHaveBeenCalledOnce()
  })

  it('only focuses a window when public and native visibility are both visible', () => {
    const context = createContext()
    const akariWindow = new TestAkariWindow(context, true)
    const nativeWindow = createNativeWindow({ visible: true })
    akariWindow.attachWindow(nativeWindow)

    akariWindow.showOrRestore()

    expect(nativeWindow.show).not.toHaveBeenCalled()
    expect(nativeWindow.focus).toHaveBeenCalledOnce()
    expect(context.logger.warn).not.toHaveBeenCalled()
  })

  it('synchronizes public state when hide finds the native window already hidden', () => {
    const context = createContext()
    const akariWindow = new TestAkariWindow(context, true)
    const nativeWindow = createNativeWindow({ visible: false })
    akariWindow.attachWindow(nativeWindow)

    akariWindow.hide()

    expect(nativeWindow.hide).not.toHaveBeenCalled()
    expect(akariWindow.state.show).toBe(false)
  })
})

class PersistentNativeWindow extends EventEmitter {
  static sharedSession = new EventEmitter()
  visible: boolean
  maximized = false
  minimized = false
  destroyed = false
  bounds = { x: 30, y: 40, width: 500, height: 400 }
  normalBounds = { x: 30, y: 40, width: 500, height: 400 }
  webContents = Object.assign(new EventEmitter(), {
    session: PersistentNativeWindow.sharedSession,
    setWindowOpenHandler: vi.fn(),
    setZoomFactor: vi.fn(),
    invalidate: vi.fn(),
    executeJavaScript: vi.fn(async () => false),
    capturePage: vi.fn(async () => ({
      isEmpty: () => false,
      resize: () => ({
        toBitmap: () => new Uint8Array(Array.from({ length: 64 }, () => [20, 16, 16, 255]).flat())
      })
    })),
    reload: vi.fn(),
    isCrashed: vi.fn(() => false),
    forcefullyCrashRenderer: vi.fn()
  })
  constructor(private readonly options: Electron.BrowserWindowConstructorOptions) {
    super()
    this.visible = options.show ?? true
  }
  isDestroyed = () => this.destroyed
  isMaximized = () => this.maximized
  isMaximizable = () => this.options.maximizable !== false
  isMinimized = () => this.minimized
  isFullScreen = () => false
  isVisible = () => this.visible
  isFocused = () => false
  getContentBounds = () => this.bounds
  getBounds = () => this.bounds
  getNormalBounds = () => this.normalBounds
  setBounds = (bounds: typeof this.bounds) => {
    this.bounds = bounds
    if (!this.maximized) {
      this.normalBounds = bounds
    }
  }
  minimize = () => {
    this.minimized = true
    this.emit('minimize')
  }
  restore = () => {
    this.minimized = false
    this.visible = true
    this.emit('restore')
  }
  setIgnoreMouseEvents = vi.fn()
  setContentBounds = (bounds: typeof this.bounds) => {
    this.bounds = bounds
    this.normalBounds = bounds
  }
  setContentProtection = vi.fn()
  setOpacity = vi.fn()
  setAlwaysOnTop = vi.fn()
  loadFile = vi.fn()
  focus = vi.fn()
  show = () => {
    this.visible = true
    this.emit('show')
  }
  showInactive = () => this.show()
  hide = () => {
    this.visible = false
    this.emit('hide')
  }
  maximize = vi.fn(() => {
    this.maximized = true
    this.bounds = { x: 0, y: 0, width: 1920, height: 1040 }
    this.emit('maximize')
    this.show()
  })
  unmaximize = () => {
    this.maximized = false
    this.bounds = this.normalBounds
    this.emit('unmaximize')
  }
  destroy = () => {
    this.destroyed = true
    this.emit('closed')
  }
}

async function launchPersistentWindow(
  stored: Map<string, unknown>,
  config: Partial<AkariBaseWindowConfig<any>>,
  suffix = 'test-window'
) {
  vi.mocked(BrowserWindow).mockImplementation(function (options) {
    return new PersistentNativeWindow(options!) as any
  })
  const context = createContext()
  context.windowManager = { settings: { contentProtection: false } }
  const window = new TestAkariWindow(
    context,
    false,
    {
      rememberPosition: true,
      rememberSize: true,
      browserWindowOptions: { show: false, frame: false },
      ...config
    },
    suffix
  )
  window.state.ready = false
  const service = context.settingFactory.register.mock.results[0].value
  service._getFromStorage.mockImplementation(async (key: string) =>
    stored.get(`window-manager-main/${suffix}/${key}`)
  )
  service._saveToStorage.mockImplementation(async (key: string, value: unknown) => {
    stored.set(`window-manager-main/${suffix}/${key}`, value)
  })
  await window.onInit()
  window.createWindow()
  const nativeWindow = window.window as unknown as PersistentNativeWindow
  nativeWindow.emit('ready-to-show')
  return { window, nativeWindow, service }
}

describe('BaseAkariWindow optional maximized-state persistence', () => {
  const key = 'window-manager-main/test-window/maximized'

  it.each([undefined, false])(
    'does not restore or overwrite stored maximization when disabled (%s)',
    async (rememberMaximized) => {
      const stored = new Map<string, unknown>([[key, true]])
      const { window, nativeWindow } = await launchPersistentWindow(stored, { rememberMaximized })
      window.showOrRestore()
      expect(nativeWindow.maximize).not.toHaveBeenCalled()
      nativeWindow.maximize()
      nativeWindow.unmaximize()
      expect(stored.get(key)).toBe(true)
    }
  )

  it.each(['show', 'showOrRestore'] as const)(
    'keeps an opted-in window hidden until %s and restores only once',
    async (showMethod) => {
      const stored = new Map<string, unknown>([[key, true]])
      const { window, nativeWindow } = await launchPersistentWindow(stored, {
        rememberMaximized: true
      })
      expect(window.state.ready).toBe(true)
      expect(nativeWindow.isVisible()).toBe(false)
      expect(nativeWindow.maximize).not.toHaveBeenCalled()
      window[showMethod](true)
      expect(nativeWindow.maximize).toHaveBeenCalledOnce()
      expect(nativeWindow.focus).not.toHaveBeenCalled()
      expect(window.state.status).toBe('maximized')
      nativeWindow.unmaximize()
      window.hide()
      window[showMethod]()
      expect(nativeWindow.maximize).toHaveBeenCalledOnce()
      expect(stored.get(key)).toBe(false)
    }
  )

  it('reads and writes each window namespace independently, including after recreation', async () => {
    const stored = new Map<string, unknown>([[key, true]])
    const { window, nativeWindow } = await launchPersistentWindow(
      stored,
      { rememberMaximized: true },
      'second-window'
    )
    window.showOrRestore()
    expect(nativeWindow.maximize).not.toHaveBeenCalled()
    nativeWindow.maximize()
    expect(stored.get('window-manager-main/second-window/maximized')).toBe(true)
    nativeWindow.destroy()
    window.createWindow()
    const replacement = window.window as unknown as PersistentNativeWindow
    replacement.emit('ready-to-show')
    expect(replacement.isVisible()).toBe(false)
    window.showOrRestore()
    expect(replacement.isMaximized()).toBe(true)
    replacement.unmaximize()
    expect(stored.get('window-manager-main/second-window/maximized')).toBe(false)
    expect(stored.get(key)).toBe(true)
  })

  it('does not maximize a non-maximizable window even with a saved preference', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map([[key, true]]), {
      rememberMaximized: true,
      browserWindowOptions: { show: false, maximizable: false }
    })
    window.showOrRestore()
    expect(nativeWindow.isVisible()).toBe(true)
    expect(nativeWindow.maximize).not.toHaveBeenCalled()
  })

  it('focuses a restored window when show is explicitly active', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map([[key, true]]), {
      rememberMaximized: true
    })
    window.show()
    expect(nativeWindow.isMaximized()).toBe(true)
    expect(nativeWindow.focus).toHaveBeenCalledOnce()
  })

  it('also restores a hidden window opened through its minimize/focus shortcut', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map([[key, true]]), {
      rememberMaximized: true
    })
    window.toggleMinimizedAndFocused()
    expect(nativeWindow.isMaximized()).toBe(true)
    expect(nativeWindow.focus).toHaveBeenCalledOnce()
  })

  it('restores an opted-in window created with show:true after recovering normal bounds', async () => {
    const bounds = { x: 50, y: 70, width: 800, height: 600 }
    const stored = new Map<string, unknown>([
      [key, true],
      ['window-manager-main/test-window/trackedBounds', bounds]
    ])
    const { nativeWindow } = await launchPersistentWindow(stored, {
      rememberMaximized: true,
      browserWindowOptions: { show: true }
    })
    expect(nativeWindow.isMaximized()).toBe(true)
    expect(nativeWindow.getNormalBounds()).toEqual(bounds)
  })
})

describe('BaseAkariWindow blank-paint recovery review fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    PersistentNativeWindow.sharedSession.removeAllListeners()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates the replacement before destroying the only window, on the third recovery', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.show()
    let replacementExistedAtDestroy = false
    const originalDestroy = nativeWindow.destroy
    nativeWindow.destroy = () => {
      replacementExistedAtDestroy = !!window.window && window.window !== (nativeWindow as any)
      originalDestroy()
    }
    window.recover()
    window.recover()
    expect(nativeWindow.webContents.reload).toHaveBeenCalledTimes(2)
    window.recover()
    expect(replacementExistedAtDestroy).toBe(true)
    expect(nativeWindow.destroyed).toBe(true)
    expect(window.window).not.toBe(nativeWindow)
    expect(window.state.ready).toBe(true)
    // per-window native init ran for both the original and the replacement
    expect(window.initializedWindows).toHaveLength(2)
    // will-download registered once for the shared persist session
    expect(PersistentNativeWindow.sharedSession.listenerCount('will-download')).toBe(1)
  })

  it('recreates directly on capture timeout instead of reloading a lost surface', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.show()
    window.noteBlank('capture-timeout')
    window.noteBlank('capture-timeout')
    expect(nativeWindow.webContents.reload).not.toHaveBeenCalled()
    expect(nativeWindow.destroyed).toBe(true)
    expect(window.window).not.toBe(nativeWindow)
  })

  it('recreates directly after repeated DOM probe failures on a visible window', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.show()
    nativeWindow.webContents.executeJavaScript.mockRejectedValue(new Error('probe failed'))
    await window.checkBlank()
    expect(nativeWindow.destroyed).toBe(false)
    await window.checkBlank()
    expect(nativeWindow.webContents.reload).not.toHaveBeenCalled()
    expect(nativeWindow.destroyed).toBe(true)
    expect(window.window).not.toBe(nativeWindow)
  })

  it('ignores DOM probe failures while hidden', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.hide()
    nativeWindow.webContents.executeJavaScript.mockRejectedValue(new Error('probe failed'))
    await window.checkBlank()
    await window.checkBlank()
    expect(nativeWindow.webContents.reload).not.toHaveBeenCalled()
    expect(nativeWindow.destroyed).toBe(false)
  })

  it('restores normal bounds after maximized recreation and unmaximize', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.show()
    nativeWindow.maximize()
    window.recreate()
    const replacement = window.window as unknown as PersistentNativeWindow
    expect(replacement.isMaximized()).toBe(true)
    expect(replacement.getNormalBounds()).toEqual({ x: 30, y: 40, width: 500, height: 400 })
    replacement.unmaximize()
    expect(replacement.getBounds()).toEqual({ x: 30, y: 40, width: 500, height: 400 })
    expect(window.state.status).toBe('normal')
  })

  it('recreates a minimized window as minimized and restores it on show', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.show()
    nativeWindow.maximize()
    nativeWindow.minimize()
    window.recreate()
    const replacement = window.window as unknown as PersistentNativeWindow
    expect(replacement.isMinimized()).toBe(true)
    expect(window.state.status).toBe('minimized')
    window.showOrRestore()
    expect(replacement.isMinimized()).toBe(false)
    expect(replacement.isVisible()).toBe(true)
    // minimized from maximized restores back to maximized
    expect(replacement.isMaximized()).toBe(true)
    expect(window.state.status).toBe('maximized')
  })

  it('does not interrupt a slow first mount, but recovers after the mount timeout', async () => {
    vi.useFakeTimers()
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.webContents.executeJavaScript.mockResolvedValue(true)
    await window.checkBlank()
    expect(nativeWindow.webContents.reload).not.toHaveBeenCalled()
    vi.advanceTimersByTime(31000)
    await vi.waitFor(() => expect(nativeWindow.webContents.reload).toHaveBeenCalledOnce())
  })

  it('recovers immediately when the DOM disappears after mounting', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    await window.checkBlank()
    nativeWindow.webContents.executeJavaScript.mockResolvedValue(true)
    await window.checkBlank()
    expect(nativeWindow.webContents.reload).toHaveBeenCalledOnce()
  })

  it('does not let an old unresponsive timer crash the replacement renderer', async () => {
    vi.useFakeTimers()
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.show()
    nativeWindow.emit('unresponsive')
    window.recreate()
    const replacement = window.window as unknown as PersistentNativeWindow
    vi.advanceTimersByTime(6000)
    expect(nativeWindow.webContents.forcefullyCrashRenderer).not.toHaveBeenCalled()
    expect(replacement.webContents.forcefullyCrashRenderer).not.toHaveBeenCalled()
  })

  it('cancels the delayed did-fail-load reload when loading succeeds', async () => {
    vi.useFakeTimers()
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.webContents.emit('did-fail-load', {}, -2, 'failed', 'file:///test.html', true)
    nativeWindow.webContents.emit('did-finish-load')
    vi.advanceTimersByTime(1500)
    expect(nativeWindow.webContents.reload).not.toHaveBeenCalled()
    expect(window.window).toBe(nativeWindow)
  })

  it('schedules a cooldown recheck after the recovery cap instead of giving up', async () => {
    vi.useFakeTimers()
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.show()
    window.recover()
    window.recover()
    window.recover()
    const replacement = window.window as unknown as PersistentNativeWindow
    // fourth attempt inside the window is capped, then retried after cooldown
    window.recover()
    expect(replacement.webContents.reload).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(61000)
    expect(replacement.webContents.reload).toHaveBeenCalledOnce()
  })

  it('checks isCrashed in the watchdog so a crashed renderer re-enters recovery', async () => {
    const { window, nativeWindow } = await launchPersistentWindow(new Map(), {})
    nativeWindow.webContents.isCrashed.mockReturnValue(true)
    await window.checkBlank()
    expect(nativeWindow.webContents.reload).toHaveBeenCalledOnce()
    expect(nativeWindow.webContents.executeJavaScript).not.toHaveBeenCalled()
  })
})

describe('isBlankPaintBitmap', () => {
  const bitmap = (pixel: [number, number, number, number], count = 64) =>
    new Uint8Array(Array.from({ length: count }, () => pixel).flat())

  it.each([
    ['pure white', [255, 255, 255, 255]],
    ['pure black', [0, 0, 0, 255]],
    ['fully transparent (mica backing with nothing painted)', [0, 0, 0, 0]]
  ] as const)('detects %s as blank', (_name, pixel) => {
    expect(isBlankPaintBitmap(bitmap([...pixel]))).toBe(true)
  })

  it('does not flag the dark theme background', () => {
    // #101014 in BGRA
    expect(isBlankPaintBitmap(bitmap([20, 16, 16, 255]))).toBe(false)
  })

  it('does not flag a mostly transparent mica window with UI painted', () => {
    const pixels: [number, number, number, number][] = Array.from({ length: 64 }, () => [
      0, 0, 0, 0
    ])
    for (let i = 0; i < 16; i += 1) {
      pixels[i] = [20, 16, 16, 255]
    }
    expect(isBlankPaintBitmap(new Uint8Array(pixels.flat()))).toBe(false)
  })

  it('does not flag an empty bitmap', () => {
    expect(isBlankPaintBitmap(new Uint8Array())).toBe(false)
  })
})
