import { is } from '@electron-toolkit/utils'
import { i18next } from '@main/i18n'
import { LEAGUE_AKARI_GITHUB } from '@shared/constants/common'
import { Paths } from '@shared/utils/types'
import {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  Event,
  IgnoreMouseEventsOptions,
  app,
  dialog,
  shell
} from 'electron'
import { compareShallow, runInAction } from 'mobx'
import EventEmitter from 'node:events'
import path from 'node:path'
import { z } from 'zod'

import type { WindowManagerMain } from '.'
import { AkariProtocolMain } from '../akari-protocol'
import { AppCommonMain } from '../app-common'
import { GameClientMain } from '../game-client'
import { AkariIpcMain } from '../ipc'
import { KeyboardShortcutsMain } from '../keyboard-shortcuts'
import { LeagueClientMain } from '../league-client'
import { AkariLogger, LoggerFactoryMain } from '../logger-factory'
import { MobxUtilsMain } from '../mobx-utils'
import { SettingSchema } from '../setting-factory'
import { SetterSettingService } from '../setting-factory/setter-setting-service'
import type { WindowManagerMainContext } from './context'
import { repositionWindowIfInvisible } from './window-position-service'

/**
 * 具备的一些基础属性
 */
export interface BaseAkariWindowBasicState {
  status: 'normal' | 'maximized' | 'minimized'

  focus: 'focused' | 'blurred'

  ready: boolean

  show: boolean

  trackedBounds: Electron.Rectangle | null
}

export interface AkariBaseWindowConfig<TSettings extends BaseAkariWindowBasicSetting> {
  baseWidth: number
  baseHeight: number
  minWidth: number
  minHeight: number

  /**
   * 设置项的额外 schema
   */
  settingSchema?: SettingSchema<TSettings>

  /**
   * HTML 入口文件, 对应 renderer 目录下对应文件
   */
  htmlEntry: string | { path: string; hash: string }

  /**
   * 重新定位窗口, 当窗口不可见时, default: false
   */
  repositionWindowIfInvisible?: boolean

  /**
   * 将记忆上一次的窗口位置, default: false
   */
  rememberPosition?: boolean

  /**
   * 将记忆上一次的窗口大小, default: false
   */
  rememberSize?: boolean

  /**
   * 将记忆上一次的最大化状态, default: false
   */
  rememberMaximized?: boolean

  /**
   * BrowserWindow 选项
   */
  browserWindowOptions?: BrowserWindowConstructorOptions
}

export interface BaseAkariWindowBasicSetting {
  pinned: boolean

  // 一些情况下, 在设置非 1 的不透明度后将完全不可见
  // 该问题位于 https://github.com/electron/electron/issues/45730
  opacity: number
}

/**
 * 截图采样判断画面是否已丢失：纯白、纯黑或全透明占绝大多数。
 * 主窗口开 mica/vibrancy 时正常画面背景区在截图里是透明的，
 * 但 UI 仍占大部分；>98% 全透明说明什么都没画出来。
 * 深色主题背景 #101014 不会被误判为纯黑。
 */
export function isBlankPaintBitmap(bitmap: Uint8Array): boolean {
  let sampled = 0
  let blank = 0
  for (let i = 0; i + 3 < bitmap.length; i += 16) {
    sampled += 1
    // BGRA
    const b = bitmap[i]
    const g = bitmap[i + 1]
    const r = bitmap[i + 2]
    const a = bitmap[i + 3]
    if (a <= 10 || (r > 245 && g > 245 && b > 245) || (r < 5 && g < 5 && b < 5)) {
      blank += 1
    }
  }
  return sampled > 0 && blank / sampled > 0.98
}

/**
 * 预制菜, 封装了窗口的常见状态
 */
export abstract class BaseAkariWindow<
  TState extends BaseAkariWindowBasicState,
  TSettings extends BaseAkariWindowBasicSetting
> extends EventEmitter {
  protected _window: BrowserWindow | null = null
  protected _namespace: string
  protected _partition: string
  protected _logger: AkariLogger

  protected _forceReadyTimerId: NodeJS.Timeout | null = null
  protected _trueClose = false

  private _renderCrashReloadCount = 0
  private _recoveryWindowStartedAt = 0
  private _unresponsiveTimer: NodeJS.Timeout | null = null
  private _blankCheckTimer: NodeJS.Timeout | null = null
  private _blankWatchdogTimer: NodeJS.Timeout | null = null
  private _consecutiveBlankChecks = 0
  private _gpuListenerRegistered = false
  private _blankCheckInFlight = false
  private _recreatingForRecovery = false

  // 白屏/卡死自恢复：统一走这里。60 秒窗口内前两次重载页面，
  // 第三次直接重建整个窗口（合成层/GPU 表面丢了时重载页面救不回来），
  // 窗口过期后计数清零，仍白的话下一轮巡检会再试，不会永久白着。
  private _reloadForRecovery(reason: string) {
    const now = Date.now()
    if (now - this._recoveryWindowStartedAt > 60000) {
      this._recoveryWindowStartedAt = now
      this._renderCrashReloadCount = 0
    }
    if (this._renderCrashReloadCount >= 3) {
      this._logger.error(
        `WebContents recovery aborted after 3 attempts (${this._namespace}): ${reason}`
      )
      return
    }
    this._renderCrashReloadCount += 1
    this._consecutiveBlankChecks = 0
    this._logger.info(
      `WebContents recovering (${this._namespace}): ${reason}, attempt ${this._renderCrashReloadCount}`
    )
    if (!this._window || this._window.isDestroyed()) {
      return
    }
    if (this._renderCrashReloadCount >= 3) {
      this._recreateWindowForRecovery(reason)
    } else {
      this._window.webContents.reload()
    }
  }

  // 重建窗口：保留位置/大小/可见/最大化状态，用 showInactive 避免抢游戏焦点。
  // 重建期间不把 state.ready 打回 false，否则主窗口的 ready 反应会
  // showOrRestore() 抢焦点；ready 保持 true，页面在后台重新加载。
  private _recreateWindowForRecovery(reason: string) {
    const old = this._window
    if (!old || old.isDestroyed()) {
      return
    }
    const bounds = old.getBounds()
    const wasVisible = old.isVisible()
    const wasMinimized = old.isMinimized()
    const wasMaximized = old.isMaximized()
    this._logger.warn(`Recreating BrowserWindow for recovery (${this._namespace}): ${reason}`)
    this._recreatingForRecovery = true
    try {
      old.destroy()
      this._window = null
      this._createWindow()
    } finally {
      this._recreatingForRecovery = false
    }
    const recreated = this._window as BrowserWindow | null
    if (recreated && !recreated.isDestroyed()) {
      recreated.setBounds(bounds)
      if (wasVisible && !wasMinimized) {
        recreated.showInactive()
        if (wasMaximized && recreated.isMaximizable()) {
          // maximize() 显示窗口但不抢焦点
          recreated.maximize()
        }
      } else if (wasMinimized) {
        runInAction(() => (this.state.status = 'minimized'))
      }
    }
  }

  private _scheduleBlankCheck(delayMs: number, reason: string) {
    if (this._blankCheckTimer) {
      clearTimeout(this._blankCheckTimer)
    }
    this._blankCheckTimer = setTimeout(() => {
      void this._checkBlank(reason)
    }, delayMs)
  }

  // 记一次“画面丢失”嫌疑：连续两次才恢复，避免加载瞬间误判。
  private _noteBlankPaint(reason: string, detail: string) {
    this._consecutiveBlankChecks += 1
    this._logger.warn(
      `BrowserWindow painted blank (${this._namespace}): ${reason} ${detail}, consecutive ${this._consecutiveBlankChecks}`
    )
    if (this._consecutiveBlankChecks >= 2) {
      this._reloadForRecovery(`blank-paint ${reason}`)
    } else {
      this._window?.webContents.invalidate()
      this._scheduleBlankCheck(3000, `${reason}-recheck`)
    }
  }

  // 白屏巡检：DOM 空了直接重载；DOM 在但画面纯白/纯黑/全透明
  // （合成层没画出来）靠截图采样发现，连续两次才恢复。
  // 主窗口常驻托盘/最小化：隐藏时也查 DOM（白了在后台先修好，
  // 显示时不用等），但不做截图判断（隐藏窗口截图不可靠）。
  private async _checkBlank(reason: string) {
    const win = this._window
    if (!win || win.isDestroyed() || this._blankCheckInFlight) {
      return
    }
    this._blankCheckInFlight = true
    try {
      const paintCheckable = win.isVisible() && !win.isMinimized()
      let domBlank: boolean | null = null
      try {
        domBlank = await Promise.race([
          win.webContents.executeJavaScript(
            `(() => { const el = document.querySelector('#app'); return !el || el.childElementCount === 0 })()`
          ) as Promise<boolean>,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000))
        ])
      } catch {
        domBlank = null
      }
      if (!this._window || this._window.isDestroyed() || this._window !== win) {
        return
      }
      if (domBlank === true) {
        this._logger.warn(`BrowserWindow blank DOM (${this._namespace}): ${reason}`)
        this._reloadForRecovery(`blank-dom ${reason}`)
        return
      }
      if (domBlank === null) {
        // 页面卡到 JS 都跑不了，交给 unresponsive 看门狗
        return
      }
      if (!paintCheckable) {
        return
      }
      // 透明窗口（对局浮窗等）不做截图判断
      if (this._config.browserWindowOptions?.transparent) {
        this._consecutiveBlankChecks = 0
        this._renderCrashReloadCount = 0
        return
      }
      try {
        // 合成层丢了时 capturePage 可能挂住或返回空图，
        // 以前直接放弃巡检，窗口就一直白着；现在都算画面丢失嫌疑。
        const image = await Promise.race([
          win.webContents.capturePage(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000))
        ])
        if (!this._window || this._window.isDestroyed() || this._window !== win) {
          return
        }
        if (!image || image.isEmpty()) {
          this._noteBlankPaint(reason, image ? 'empty-capture' : 'capture-timeout')
          return
        }
        const bitmap = image.resize({ width: 64 }).toBitmap()
        if (isBlankPaintBitmap(bitmap)) {
          this._noteBlankPaint(reason, 'blank-bitmap')
          return
        }
        // 画面正常，清零计数
        this._consecutiveBlankChecks = 0
        this._renderCrashReloadCount = 0
      } catch {
        this._noteBlankPaint(reason, 'capture-failed')
      }
    } finally {
      this._blankCheckInFlight = false
    }
  }

  private _wasMaximized = false
  private _pendingMaximizedRestore = false

  protected readonly _settingService: SetterSettingService<TSettings>

  protected readonly _appCommon: AppCommonMain

  /** an alias for this._context.ipc */
  protected readonly _ipc: AkariIpcMain

  /** an alias for this._context.mobxUtils */
  protected readonly _mobxUtils: MobxUtilsMain

  /** an alias for this._context.leagueClient */
  protected readonly _leagueClient: LeagueClientMain

  /** an alias for this._context.gameClient */
  protected readonly _gameClient: GameClientMain

  /** an alias for this._context.windowManager */
  protected readonly _windowManager: WindowManagerMain

  /** an alias for this._context.loggerFactory */
  protected readonly _loggerFactory: LoggerFactoryMain

  /** an alias for this._context.protocol */
  protected readonly _protocol: AkariProtocolMain

  protected readonly _keyboardShortcuts: KeyboardShortcutsMain

  constructor(
    /**
     * 由窗口管理器提供的上下文信息
     */
    protected _context: WindowManagerMainContext,

    /**
     * 命名空间后缀, {windowManagerId}/{suffix}
     */
    protected _namespaceSuffix: string,

    /**
     * 窗口封装状态
     */
    public state: TState,

    /**
     * 窗口设置项状态
     */
    public settings: TSettings,

    protected _config: AkariBaseWindowConfig<TSettings>
  ) {
    super()

    this._namespace = `${_context.namespace}/${_namespaceSuffix}`
    this._partition = `persist:${_namespaceSuffix}`
    this._logger = _context.loggerFactory.create(this._namespace)
    this._appCommon = _context.appCommon
    this._ipc = _context.ipc
    this._mobxUtils = _context.mobxUtils
    this._leagueClient = _context.leagueClient
    this._gameClient = _context.gameClient
    this._windowManager = _context.windowManager
    this._loggerFactory = _context.loggerFactory
    this._protocol = _context.protocol
    this._keyboardShortcuts = _context.keyboardShortcuts
    this._settingService = _context.settingFactory.register(
      this._namespace,
      {
        // @ts-ignore
        pinned: { default: this.settings.pinned, schema: z.boolean() },
        opacity: { default: this.settings.opacity, schema: z.number() },
        ...this._config.settingSchema
      },
      this.settings
    )
  }

  get window() {
    return this._window
  }

  protected _baseWindowIpcCall() {
    this._context.ipc.onCall(this._namespace, 'setSize', async (_, width, height, animate) => {
      this._window?.setSize(width, height, animate)
    })

    this._context.ipc.onCall(this._namespace, 'getSize', async () => {
      return this._window?.getSize()
    })

    this._context.ipc.onCall(this._namespace, 'setPosition', async (_, x, y, animate) => {
      this._window?.setPosition(x, y, animate)
    })

    this._context.ipc.onCall(this._namespace, 'getPosition', async () => {
      return this._window?.getPosition()
    })

    this._context.ipc.onCall(this._namespace, 'minimize', async () => {
      this._window?.minimize()
    })

    this._context.ipc.onCall(this._namespace, 'maximize', async () => {
      this._window?.maximize()
    })

    this._context.ipc.onCall(this._namespace, 'unmaximize', async () => {
      this._window?.unmaximize()
    })

    this._context.ipc.onCall(this._namespace, 'restore', async () => {
      this._window?.restore()
    })

    this._context.ipc.onCall(this._namespace, 'close', async () => {
      this._window?.close()
    })

    this._context.ipc.onCall(this._namespace, 'toggleDevtools', async () => {
      this._window?.webContents.toggleDevTools()
    })

    this._context.ipc.onCall(this._namespace, 'setTitle', (_, title) => {
      this._window?.setTitle(title)
    })

    this._context.ipc.onCall(this._namespace, 'hide', () => {
      this.hide()
    })

    this._context.ipc.onCall(this._namespace, 'show', (_, inactive: boolean = false) => {
      this.showOrRestore(inactive)
    })

    this._context.ipc.onCall(this._namespace, 'resetPosition', () => {
      this.resetPosition()
    })

    this._context.ipc.onCall(this._namespace, 'repositionWindowIfInvisible', () => {
      this.repositionWindowIfInvisible()
    })

    this._context.ipc.onCall(this._namespace, 'downloadUrl', (event, url: string) => {
      const sender = event.sender
      sender.downloadURL(url)
    })

    this._context.ipc.onCall(
      this._namespace,
      'setIgnoreMouseEvents',
      (_, ignore, options: IgnoreMouseEventsOptions) => {
        this._window?.setIgnoreMouseEvents(ignore, options)
      }
    )
  }

  protected _baseWindowObservations() {
    this._context.mobxUtils.reaction(
      () => this.settings.opacity,
      (o) => {
        this._window?.setOpacity(o)
      },
      { fireImmediately: true }
    )

    this._context.mobxUtils.reaction(
      () => this.settings.pinned,
      (pinned) => {
        this._window?.setAlwaysOnTop(pinned, 'screen-saver')
      },
      { fireImmediately: true }
    )

    this._context.mobxUtils.reaction(
      () => this.state.trackedBounds,
      (bounds) => {
        if (bounds) {
          this._settingService._saveToStorage('trackedBounds', bounds, { delay: 1000 })
        }
      },
      { equals: compareShallow }
    )

    this._context.mobxUtils.reaction(
      () => this._windowManager.settings.contentProtection,
      (enabled) => {
        this._window?.setContentProtection(enabled)
      },
      { fireImmediately: true }
    )
  }

  protected _createWindow() {
    const { webPreferences, ...rest } = this._config.browserWindowOptions || {}

    this._pendingMaximizedRestore = this._config.rememberMaximized === true && this._wasMaximized

    this._window = new BrowserWindow({
      width: this._config.baseWidth,
      height: this._config.baseHeight,
      minWidth: this._config.minWidth,
      minHeight: this._config.minHeight,
      fullscreenable: false,
      // 非透明窗口默认深色背景，避免加载/恢复瞬间闪白
      ...(rest.backgroundColor || rest.transparent ? {} : { backgroundColor: '#101014' }),
      webPreferences: {
        preload: path.join(__dirname, '../preload/index.js'),
        sandbox: false,
        spellcheck: false,
        partition: this._partition,
        // Disabling this can leave hidden Windows windows with stale rendering and input state.
        // Keep Electron's default throttling behavior unless a window has a proven need to opt out.
        backgroundThrottling: true,
        additionalArguments: [`--akari-window-type=${this._namespaceSuffix}`],
        ...webPreferences
      },
      ...rest
    })

    const createdWindow = this._window

    this._window.once('ready-to-show', () => {
      this._logger.info(`BrowserWindow ready-to-show (${this._namespace})`)

      if (this._forceReadyTimerId) {
        clearTimeout(this._forceReadyTimerId)
        this._forceReadyTimerId = null
      }
      if (!this._config.rememberMaximized) {
        runInAction(() => (this.state.ready = true))
        if (this._window && this._config.repositionWindowIfInvisible) {
          repositionWindowIfInvisible(this._window)
        }
      } else if (!this.state.ready) {
        this._markReady()
      }
    })

    runInAction(() => {
      this.state.show = this._config.browserWindowOptions?.show ?? true

      // type guard
      if (!this._window) {
        return
      }

      if (this._window.isMinimized()) {
        this.state.status = 'minimized'
      } else {
        this.state.status = 'normal'
      }
    })

    this._window.webContents.on('before-input-event', (event, input) => {
      if (
        (input.control && input.key.toLowerCase() === 'w') ||
        (input.control && input.key.toLowerCase() === 'r') ||
        (input.meta && input.key.toLowerCase() === 'r')
      ) {
        event.preventDefault()
      }
    })

    this._window.setContentProtection(this._windowManager.settings.contentProtection)
    this._window.setOpacity(this.settings.opacity)
    this._window.setAlwaysOnTop(this.settings.pinned, 'screen-saver')

    runInAction(() => (this.state.focus = this._window!.isFocused() ? 'focused' : 'blurred'))

    if (this.state.trackedBounds) {
      if (this._config.rememberPosition && this._config.rememberSize) {
        this._window.setContentBounds(this.state.trackedBounds)
      } else if (this._config.rememberPosition) {
        this._window.setPosition(this.state.trackedBounds.x, this.state.trackedBounds.y)
      } else if (this._config.rememberSize) {
        this._window.setContentSize(this.state.trackedBounds.width, this.state.trackedBounds.height)
        this._window.center()
      }
    }

    this._window.webContents.on('dom-ready', () => {
      this._logger.info(`WebContents dom-ready (${this._namespace})`)
    })

    this._window.webContents.on('did-finish-load', () => {
      this._window?.webContents.setZoomFactor(1.0)

      this._logger.info(`WebContents did-finish-load (${this._namespace})`)

      if (this._forceReadyTimerId) {
        clearTimeout(this._forceReadyTimerId)
        this._forceReadyTimerId = null
      }

      this._scheduleBlankCheck(3000, 'did-finish-load')

      if (this.state.ready) {
        return
      }

      this._forceReadyTimerId = setTimeout(() => {
        this._logger.warn(`WebContents force-ready (${this._namespace})`)
        if (this._config.rememberMaximized) {
          this._markReady()
        } else {
          runInAction(() => (this.state.ready = true))
        }
      }, 5000)
    })

    this._window.webContents.on(
      'did-fail-load',
      (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
        this._logger.error(`WebContents did-fail-load (${this._namespace})`, {
          errorCode,
          errorDescription,
          validatedURL,
          isMainFrame
        })
        // 主框架加载失败（-3 是主动取消，不算）就延迟重载，别留白窗
        if (isMainFrame && errorCode !== -3) {
          setTimeout(() => this._reloadForRecovery(`did-fail-load ${errorCode}`), 1000)
        }
      }
    )

    this._window.webContents.on('render-process-gone', (_event, details) => {
      this._logger.warn(`WebContents render-process-gone (${this._namespace})`, details)

      // 渲染进程崩了（非正常退出）就自动重载窗口，不用重启软件。
      // details.reason: 'clean-exit' | 'abnormal-exit' | 'crashed' | 'killed' | 'oom'
      if (details.reason === 'clean-exit') {
        return
      }

      this._reloadForRecovery(`render-process-gone ${details.reason}`)
    })

    // GPU 进程崩了时渲染进程还活着、DOM 也在，只是画面变白，
    // 上面的事件都不会触发，必须单独监听并巡检恢复。
    if (!this._gpuListenerRegistered && typeof app.on === 'function') {
      this._gpuListenerRegistered = true
      app.on('child-process-gone', (_event, details) => {
        if (details.type !== 'GPU' || details.reason === 'clean-exit') {
          return
        }
        this._logger.warn(`GPU process gone (${this._namespace})`, details)
        if (this._window && !this._window.isDestroyed() && this._window.isVisible()) {
          this._window.webContents.invalidate()
          this._consecutiveBlankChecks = Math.max(this._consecutiveBlankChecks, 1)
          this._scheduleBlankCheck(2000, 'gpu-process-gone')
        }
      })
    }

    // 周期巡检：窗口一直可见时 show 不会再触发，白了也要能自己发现。
    if (this._blankWatchdogTimer) {
      clearInterval(this._blankWatchdogTimer)
    }
    this._blankWatchdogTimer = setInterval(() => {
      void this._checkBlank('watchdog')
    }, 10000)
    this._blankWatchdogTimer.unref?.()

    this._window.on('unresponsive', () => {
      this._logger.warn(`BrowserWindow unresponsive (${this._namespace})`)
      // 卡死超过 5 秒还不恢复，就强制崩掉渲染进程，
      // 由 render-process-gone 的自恢复重载（直接 reload 卡死的页面没用）
      if (this._unresponsiveTimer) {
        clearTimeout(this._unresponsiveTimer)
      }
      this._unresponsiveTimer = setTimeout(() => {
        this._logger.error(
          `BrowserWindow still unresponsive after 5s, forcefully crashing renderer (${this._namespace})`
        )
        if (this._window && !this._window.isDestroyed()) {
          this._window.webContents.forcefullyCrashRenderer()
        }
      }, 5000)
    })

    this._window.on('responsive', () => {
      this._logger.info(`BrowserWindow responsive (${this._namespace})`)
      if (this._unresponsiveTimer) {
        clearTimeout(this._unresponsiveTimer)
        this._unresponsiveTimer = null
      }
    })

    this._window.webContents.setWindowOpenHandler((details) => {
      dialog
        .showMessageBox(this._window!, {
          type: 'question',
          buttons: [i18next.t('yes', { ns: 'common' }), i18next.t('no', { ns: 'common' })],
          defaultId: 0,
          title: i18next.t('confirm', { ns: 'common' }),
          message: details.url.startsWith(LEAGUE_AKARI_GITHUB)
            ? i18next.t('windowOpenHandler.toAkari')
            : i18next.t('windowOpenHandler.toExternalLink', {
                target: new URL(details.url).origin
              }),
          detail: details.url
        })
        .then((r) => {
          if (r.response === 0) {
            shell.openExternal(details.url)
          }
        })

      return { action: 'deny' }
    })

    this._window.on('unmaximize', () => {
      runInAction(() => (this.state.status = this._window?.isMinimized() ? 'minimized' : 'normal'))
      // Minimizing must retain the last normal/maximized choice.
      if (!this._window?.isMinimized()) {
        this._saveMaximizedState(false)
      }
    })

    this._window.on('maximize', () => {
      runInAction(() => (this.state.status = 'maximized'))
      // macOS zoom animations emit intermediate normal resizes. getNormalBounds returns
      // outer bounds, so it can replace tracked content bounds only for frameless windows.
      if (
        this._config.rememberMaximized &&
        this._config.browserWindowOptions?.frame === false &&
        this._context.shared.global.platform === 'darwin'
      ) {
        runInAction(() => (this.state.trackedBounds = this._window!.getNormalBounds()))
      }
      this._saveMaximizedState(true)
    })

    this._window.on('minimize', () => {
      runInAction(() => (this.state.status = 'minimized'))
    })

    this._window.on('restore', () => {
      runInAction(() => (this.state.status = this._window?.isMaximized() ? 'maximized' : 'normal'))
      // 从最小化恢复不触发 show，单独巡检一次（主窗口常这样白着回来）
      this._window?.webContents.invalidate()
      this._scheduleBlankCheck(3000, 'restore')
    })

    this._window.on('focus', () => {
      runInAction(() => (this.state.focus = 'focused'))
    })

    this._window.on('blur', () => {
      runInAction(() => (this.state.focus = 'blurred'))
    })

    this._window.on('show', () => {
      if (this._window !== createdWindow) {
        return
      }
      this._logger.info(`BrowserWindow show (${this._namespace})`)
      runInAction(() => (this.state.show = true))
      // 显示时强制重绘一次，治“页面在、但没画出来”的白窗
      this._window?.webContents.invalidate()
      this._scheduleBlankCheck(3000, 'show')
    })

    this._window.on('hide', () => {
      if (this._window !== createdWindow) {
        return
      }
      this._logger.info(`BrowserWindow hide (${this._namespace})`)
      runInAction(() => (this.state.show = false))
    })

    this._window.on('closed', () => {
      // 重建恢复时旧窗口的 closed 不能清掉新窗口的巡检/引用/ready
      if (this._window !== createdWindow) {
        return
      }
      if (this._blankWatchdogTimer) {
        clearInterval(this._blankWatchdogTimer)
        this._blankWatchdogTimer = null
      }
      this._logger.info(`BrowserWindow closed (${this._namespace})`)
      if (!this._recreatingForRecovery) {
        runInAction(() => (this.state.ready = false))
      }
      this._window = null
    })

    const saveBounds = () => {
      if (!this._window) {
        return
      }

      if (
        !this._window.isMinimized() &&
        !this._window.isMaximized() &&
        !this._window.isFullScreen()
      ) {
        const bounds = this._window.getContentBounds()
        runInAction(() => (this.state.trackedBounds = bounds))
      }
    }

    this._window.on('move', () => {
      saveBounds()
    })

    this._window.on('resize', () => {
      saveBounds()
    })

    this._window.on('page-title-updated', (e) => e.preventDefault())

    this._window.on('close', (e) => {
      this.handleClose(e)
    })

    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
      if (typeof this._config.htmlEntry !== 'string') {
        this._window.loadURL(
          `${process.env['ELECTRON_RENDERER_URL']}/${this._config.htmlEntry.path}#${this._config.htmlEntry.hash}`
        )
      } else {
        this._window.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/${this._config.htmlEntry}`)
      }
    } else {
      if (typeof this._config.htmlEntry !== 'string') {
        this._window.loadFile(path.join(__dirname, `../renderer/${this._config.htmlEntry.path}`), {
          hash: this._config.htmlEntry.hash
        })
      } else {
        this._window.loadFile(path.join(__dirname, `../renderer/${this._config.htmlEntry}`))
      }
    }

    this._window.webContents.session.on('will-download', (_event, item) => {
      const filename = item.getFilename()
      const url = item.getURL()
      const taskId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

      item.setSaveDialogOptions({
        title: i18next.t('window-manager-main.download.dialogTitle'),
        defaultPath: path.join(app.getPath('downloads'), filename),
        buttonLabel: i18next.t('window-manager-main.download.dialogButtonLabel')
      })

      runInAction(() => {
        this._windowManager.state.addDownloadTask({
          id: taskId,
          filename,
          url,
          savePath: '',
          receivedBytes: 0,
          totalBytes: item.getTotalBytes(),
          state: 'progressing',
          startTime: Date.now()
        })
      })

      item.on('updated', (_e, state) => {
        if (state === 'progressing') {
          const received = item.getReceivedBytes()
          const total = item.getTotalBytes()

          runInAction(() => {
            this._windowManager.state.updateDownloadTask(taskId, {
              receivedBytes: received,
              totalBytes: total,
              state: 'progressing'
            })
          })
        }
      })

      item.once('done', (_e, state) => {
        const endTime = Date.now()
        const savePath = item.getSavePath()

        if (state === 'completed') {
          this._logger.info(`Download completed: ${savePath}`)
        } else {
          this._logger.info(`Download ended with state: ${state}`)
        }

        runInAction(() => {
          this._windowManager.state.updateDownloadTask(taskId, {
            state: state as 'completed' | 'interrupted' | 'cancelled',
            savePath,
            endTime,
            receivedBytes: item.getReceivedBytes(),
            totalBytes: item.getTotalBytes()
          })
        })
      })
    })

    this._logger.info(`Create ${this._namespace}`)
  }

  private _markReady() {
    if (this._window && this._config.repositionWindowIfInvisible) {
      repositionWindowIfInvisible(this._window)
    }

    // Consumers may show the window synchronously: finish normal-bounds recovery first.
    runInAction(() => (this.state.ready = true))

    // Also cover show:true and explicit show calls made before ready, without opening hidden windows.
    if (this._window?.isVisible()) {
      this._restoreMaximizedState()
    }
  }

  private _restoreMaximizedState() {
    if (!this._window || !this.state.ready || !this._pendingMaximizedRestore) {
      return false
    }

    this._pendingMaximizedRestore = false
    if (this._window.isMaximizable()) {
      this._window.maximize()
      return true
    }

    return false
  }

  private _saveMaximizedState(maximized: boolean) {
    if (!this._config.rememberMaximized || this._context.shared.global.isReadyToQuit) {
      return
    }

    this._pendingMaximizedRestore = false
    if (this._wasMaximized === maximized) {
      return
    }

    this._wasMaximized = maximized
    // Use the existing per-window queue, flushed on normal shutdown.
    void this._settingService._saveToStorage('maximized', maximized, { delay: 0 })
  }

  setOpacity(opacity: number) {
    runInAction(() => {
      this.settings.opacity = opacity
    })
  }

  setPinned(pinned: boolean) {
    runInAction(() => {
      this.settings.pinned = pinned
    })
  }

  createWindow() {
    if (!this._window || this._window.isDestroyed()) {
      this._createWindow()
    }
  }

  showOrRestore(inactive = false) {
    if (this._window) {
      this._restoreMaximizedState()
      if (this._window.isMinimized()) {
        this._window.restore()

        if (!inactive) {
          this._window.focus()
        }

        this._syncShowStateFromWindow()

        return
      }

      const nativeVisible = this._window.isVisible()
      if (!this.state.show || !nativeVisible) {
        if (this.state.show !== nativeVisible) {
          this._logger.warn(
            `Window visibility state mismatch (${this._namespace}): state.show=${this.state.show}, nativeVisible=${nativeVisible}; reissuing show`
          )
        }

        if (inactive) {
          this._window.showInactive()
        } else {
          this._window.show()
        }

        this._syncShowStateFromWindow()

        return
      }
      if (!inactive) {
        this._window.focus()
      }

      this._syncShowStateFromWindow()
    }
  }

  show(inactive = false) {
    if (!this._window) {
      return
    }

    if (this._restoreMaximizedState() && !inactive) {
      // maximize() shows a hidden window without focusing it.
      this._window.focus()
    }

    if (this._window.isMinimized()) {
      this._window.restore()

      if (!inactive) {
        this._window.focus()
      }

      this._syncShowStateFromWindow()

      return
    }

    const nativeVisible = this._window.isVisible()
    if (!this.state.show || !nativeVisible) {
      if (this.state.show !== nativeVisible) {
        this._logger.warn(
          `Window visibility state mismatch (${this._namespace}): state.show=${this.state.show}, nativeVisible=${nativeVisible}; reissuing show`
        )
      }

      if (inactive) {
        this._window.showInactive()
      } else {
        this._window.show()
      }

      this._syncShowStateFromWindow()
    }
  }

  hide() {
    if (!this._window) {
      return
    }

    if (this._window.isVisible() || this._window.isMinimized()) {
      this._window.hide()
    }

    this._syncShowStateFromWindow()
  }

  private _syncShowStateFromWindow() {
    if (!this._window) {
      return
    }

    const show = this._window.isVisible()
    if (this.state.show !== show) {
      runInAction(() => (this.state.show = show))
    }
  }

  /**
   * 隐藏窗口或真正关闭窗口
   *
   * @param trueClose 否则为 hide
   */
  close(trueClose = false) {
    if (this._window) {
      this._trueClose = trueClose
      this._window.close()
      this._trueClose = false
    }
  }

  resetPosition() {
    if (this._window) {
      this._window.center()
    }

    this._logger.info(`Reset ${this._namespace} position to main display center`)
  }

  repositionWindowIfInvisible() {
    if (this._window) {
      repositionWindowIfInvisible(this._window)
    }

    this._logger.info(`Reposition ${this._namespace} window if invisible`)
  }

  toggleDevtools() {
    this._window?.webContents.toggleDevTools()
  }

  toggleMinimizedAndFocused() {
    if (this._window) {
      if (!this.state.show) {
        this.showOrRestore()
        return
      }

      if (this._window.isMinimized()) {
        this._window.restore()
        this._window.focus()
      } else {
        this._window.minimize()
      }
    }
  }

  protected getStatePropKeys(): readonly Paths<TState>[] {
    return []
  }

  protected getSettingPropKeys(): readonly Paths<TSettings>[] {
    return []
  }

  /**
   * 默认的关闭行为是隐藏窗口
   */
  protected handleClose(e: Event) {
    if (this._trueClose || this._context.shared.global.isReadyToQuit) {
      return
    }

    e.preventDefault()
    this.hide()
  }

  async onInit() {
    await this._settingService.applyToState()

    this._protocol.registerPartition(this._partition)

    // @ts-ignore
    this._context.mobxUtils.propSync(this._namespace, 'state', this.state, [
      'focus',
      'ready',
      'status',
      'show',
      'trackedBounds',
      ...this.getStatePropKeys()
    ])

    // @ts-ignore
    this._context.mobxUtils.propSync(this._namespace, 'settings', this.settings, [
      'opacity',
      'pinned',
      ...this.getSettingPropKeys()
    ])

    const bounds = await this._settingService._getFromStorage('trackedBounds')
    if (bounds) {
      runInAction(() => (this.state.trackedBounds = bounds))
    }

    if (this._config.rememberMaximized) {
      this._wasMaximized = (await this._settingService._getFromStorage('maximized')) === true
    }

    this._baseWindowIpcCall()
    this._baseWindowObservations()
  }

  async onDispose() {
    if (this._blankWatchdogTimer) {
      clearInterval(this._blankWatchdogTimer)
      this._blankWatchdogTimer = null
    }
    if (this._blankCheckTimer) {
      clearTimeout(this._blankCheckTimer)
      this._blankCheckTimer = null
    }
    if (this._forceReadyTimerId) {
      clearTimeout(this._forceReadyTimerId)
      this._forceReadyTimerId = null
    }
  }

  async onFinish() {}
}
