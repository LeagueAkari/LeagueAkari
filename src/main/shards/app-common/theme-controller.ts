import { i18next } from '@main/i18n'
import { nativeTheme, systemPreferences } from 'electron'

import type { AppCommonMainContext } from './context'

export class AppCommonThemeController {
  private _stopSystemModeWatch?: () => void

  constructor(private readonly context: AppCommonMainContext) {}

  watch() {
    this._watchLocale()
    this._stopSystemModeWatch = this._watchSystemMode()
    this._watchTheme()
  }

  dispose() {
    this._stopSystemModeWatch?.()
  }

  private _watchLocale() {
    this.context.mobxUtils.reaction(
      () => this.context.settings.locale,
      (locale) => {
        i18next.changeLanguage(locale)
      },
      { fireImmediately: true }
    )
  }

  private _watchTheme() {
    this.context.mobxUtils.reaction(
      () => this.context.settings.theme.mode,
      (source) => {
        nativeTheme.themeSource = source
      },
      { fireImmediately: true }
    )
  }

  private _watchSystemMode() {
    if (process.platform === 'darwin') {
      const update = () => {
        const style = systemPreferences.getUserDefault('AppleInterfaceStyle', 'string')
        this.context.state.setSystemMode(style === 'Dark' ? 'dark' : 'light')
      }

      const id = systemPreferences.subscribeNotification(
        'AppleInterfaceThemeChangedNotification',
        update
      )
      update()

      return () => systemPreferences.unsubscribeNotification(id)
    }

    const update = () => {
      const dark =
        process.platform === 'win32'
          ? nativeTheme.shouldUseDarkColorsForSystemIntegratedUI
          : nativeTheme.shouldUseDarkColors
      this.context.state.setSystemMode(dark ? 'dark' : 'light')
    }

    nativeTheme.on('updated', update)
    update()

    return () => nativeTheme.off('updated', update)
  }
}
