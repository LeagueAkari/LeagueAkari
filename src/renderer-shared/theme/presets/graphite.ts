import { type ThemePreset, popupOverrides } from './base.ts'
import { createColorPreset } from './color-preset.ts'

export const graphiteLight = createColorPreset({
  accent: '#205e85',
  accentHover: '#154d73',
  accentPressed: '#124263',
  onAccent: '#ffffff',

  background: '#edf2f6',
  surface: '#f6f9fb',
  raised: '#fcfdfe',
  sidebar: '#dae4ec',
  text: '#233546',
  secondaryText: '#40566a',
  mutedText: '#546a7b',
  tint: [82, 117, 145],

  success: '#28765f',
  warning: '#945a17',
  error: '#ab4353',
  win: '#4686ba',
  loss: '#bc6176'
})

const accent = '#69caff'

const colors = {
  '--la-color-accent': accent,
  '--la-color-on-accent': '#07131d',
  '--la-color-bg-primary': '#09121c',
  '--la-color-text-primary': '#e2edf7',
  '--la-color-link': accent,
  '--la-scrollbar-thumb': '#31506c',
  '--la-scrollbar-thumb-hover': '#3d678b',
  '--la-select-menu-bg': '#152436f6',
  '--la-message-bg': '#152436',
  '--la-popconfirm-bg': '#101c2cf3',
  '--la-popover-border': 'rgba(148, 173, 197, 0.24)',

  '--la-sidebar-bg': 'rgba(8, 18, 28, 0.56)',
  '--la-sidebar-border': 'rgba(148, 173, 197, 0.2)',

  '--la-card-tint-rgb': '148 173 197',
  '--la-card-border-rgb': '148 173 197',
  '--la-card-surface-95': 'rgba(16, 31, 46, 0.95)',
  '--la-card-surface-90': 'rgba(18, 35, 52, 0.9)',
  '--la-card-muted-surface': 'rgba(25, 44, 63, 0.9)',

  '--la-match-card-win-bg': 'rgba(42, 137, 191, 0.24)',
  '--la-match-card-loss-bg': 'rgba(190, 74, 96, 0.24)',
  '--la-match-card-neutral-bg': 'rgba(96, 118, 139, 0.18)',

  '--la-selection-control-ring': 'rgba(78, 195, 255, 0.45)',
  '--la-switch-glow': 'rgba(78, 195, 255, 0.35)'
}

export const graphite: ThemePreset = {
  colors,
  overrides: {
    common: {
      bodyColor: colors['--la-color-bg-primary'],
      cardColor: '#152436',
      modalColor: '#101c2c',
      tableColor: '#101c2c',
      popoverColor: '#101c2cf5',
      primaryColor: accent,
      primaryColorHover: '#4ebeff',
      primaryColorPressed: '#2da6e6',
      primaryColorSuppl: 'rgba(105, 202, 255, 0.16)',
      infoColor: '#69caff',
      infoColorHover: '#4ebeff',
      infoColorPressed: '#2da6e6',
      infoColorSuppl: 'rgba(105, 202, 255, 0.16)',
      successColor: '#4cb882',
      successColorHover: '#3ea571',
      successColorPressed: '#338e61',
      successColorSuppl: 'rgba(76, 184, 130, 0.16)',
      warningColor: '#f0b36b',
      warningColorHover: '#e2a35a',
      warningColorPressed: '#c98a42',
      warningColorSuppl: 'rgba(242, 184, 106, 0.16)',
      errorColor: '#ff7c94',
      errorColorHover: '#ef6d86',
      errorColorPressed: '#d95c74',
      errorColorSuppl: 'rgba(255, 124, 148, 0.16)',
      textColorBase: colors['--la-color-text-primary'],
      textColor1: colors['--la-color-text-primary'],
      textColor2: 'rgba(226, 237, 247, 0.9)',
      textColor3: 'rgba(162, 182, 204, 0.94)',
      textColorDisabled: 'rgba(162, 182, 204, 0.45)',
      placeholderColor: 'rgba(162, 182, 204, 0.7)',
      iconColor: 'rgba(162, 182, 204, 0.85)',
      iconColorHover: '#e2edf7',
      iconColorPressed: 'rgba(226, 237, 247, 0.8)',
      borderColor: 'rgba(148, 173, 197, 0.24)',
      dividerColor: 'rgba(148, 173, 197, 0.18)',
      inputColor: 'rgba(148, 173, 197, 0.13)',
      actionColor: 'rgba(148, 173, 197, 0.08)',
      hoverColor: 'rgba(105, 202, 255, 0.11)',
      pressedColor: 'rgba(105, 202, 255, 0.16)',
      buttonColor2: 'rgba(148, 173, 197, 0.12)',
      buttonColor2Hover: 'rgba(148, 173, 197, 0.18)',
      buttonColor2Pressed: 'rgba(148, 173, 197, 0.12)'
    },
    Notification: {
      color: '#152436f2'
    },
    Card: {
      color: '#0000',
      colorModal: '#152436',
      borderColor: 'rgba(148, 173, 197, 0.24)',
      borderColorModal: 'rgba(148, 173, 197, 0.24)'
    },
    Button: {
      colorSecondary: 'rgba(148, 173, 197, 0.12)',
      colorSecondaryHover: 'rgba(148, 173, 197, 0.2)',
      colorSecondaryPressed: 'rgba(148, 173, 197, 0.16)',
      border: '1px solid rgba(148, 173, 197, 0.26)',
      borderHover: '1px solid rgba(148, 173, 197, 0.4)',
      borderPressed: '1px solid rgba(148, 173, 197, 0.32)',
      textColor: '#dde7f1',
      textColorHover: '#f3f9ff',
      textColorPressed: '#d4e3f0',
      textColorPrimary: colors['--la-color-on-accent'],
      textColorHoverPrimary: colors['--la-color-on-accent'],
      textColorPressedPrimary: colors['--la-color-on-accent']
    },
    Switch: {
      railColor: 'rgba(148, 173, 197, 0.32)',
      railColorActive: accent,
      buttonColor: '#e4f5ff',
      iconColor: '#07131d',
      textColor: 'rgba(158, 178, 198, 0.95)',
      loadingColor: '#e4f5ff',
      buttonBoxShadow: '0 0 0 1px rgba(7, 19, 29, 0.45)'
    },
    Checkbox: {
      color: 'rgba(148, 173, 197, 0.12)',
      border: '1px solid rgba(148, 173, 197, 0.34)',
      checkMarkColor: '#e6f4ff',
      textColor: '#dde7f1',
      boxShadowFocus: '0 0 0 2px rgba(105, 202, 255, 0.3)'
    },
    Radio: {
      color: 'rgba(148, 173, 197, 0.28)',
      colorActive: accent,
      buttonColor: 'rgba(148, 173, 197, 0.12)',
      buttonBorderColor: 'rgba(148, 173, 197, 0.34)',
      buttonTextColor: '#dde7f1',
      buttonTextColorActive: '#e6f4ff'
    },
    ...popupOverrides(colors),
    Dropdown: {
      color: '#101c2cf5'
    }
  }
}
