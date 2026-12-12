import type { AppColorTheme } from '@shared/types/app-theme'
import { type GlobalThemeOverrides, darkTheme, lightTheme } from 'naive-ui'

export function getNaiveUiTheme(mode: AppColorTheme) {
  return mode === 'dark' ? darkTheme : lightTheme
}

export interface ThemePreset {
  colors: Record<`--la-${string}`, string>
  overrides?: GlobalThemeOverrides
}

export const baseOverrides: GlobalThemeOverrides = {
  Notification: {
    padding: '12px',
    titleFontSize: '13px',
    titleFontWeight: '700',
    descriptionFontSize: '13px',
    avatarSize: '20px'
  },
  Popover: { fontSize: '12px' },
  Menu: { padding: '1px' },
  Checkbox: { fontSizeSmall: '13px' },
  Scrollbar: { width: '6px' }
}

export const compactMessage = {
  padding: '4px 8px',
  fontSize: '12px',
  iconSize: '16px',
  iconMargin: '0 4px 0 0'
}

interface PopupColors {
  '--la-message-bg': string
  '--la-select-menu-bg': string
  '--la-color-text-primary': string
  '--la-tooltip-bg'?: string
  '--la-tooltip-text'?: string
}

export function popupOverrides(colors: PopupColors, compact = true) {
  const messageColor = colors['--la-message-bg']

  return {
    Message: {
      ...(compact && compactMessage),
      color: messageColor,
      colorInfo: messageColor,
      colorSuccess: messageColor,
      colorWarning: messageColor,
      colorError: messageColor,
      colorLoading: messageColor
    },
    InternalSelectMenu: { color: colors['--la-select-menu-bg'] },
    Tooltip: {
      color: colors['--la-tooltip-bg'] ?? colors['--la-select-menu-bg'],
      textColor: colors['--la-tooltip-text'] ?? colors['--la-color-text-primary']
    }
  }
}
