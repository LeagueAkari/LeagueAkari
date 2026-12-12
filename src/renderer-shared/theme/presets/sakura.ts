import { type ThemePreset, popupOverrides } from './base.ts'

const accent = '#d45a86'

const colors = {
  '--la-color-accent': accent,
  '--la-color-on-accent': '#fffafc',
  '--la-color-bg-primary': '#fff4f6',
  '--la-color-text-primary': 'rgba(49, 44, 52, 0.92)',
  '--la-color-link': accent,
  '--la-scrollbar-thumb': '#ebb0ca',
  '--la-scrollbar-thumb-hover': '#da8aac',
  '--la-select-menu-bg': '#fffafb',
  '--la-message-bg': '#fff0f4',
  '--la-popconfirm-bg': '#fff6f8',
  '--la-popover-border': 'rgba(200, 88, 135, 0.24)',

  '--la-sidebar-bg': 'rgba(245, 231, 236, 0.58)',
  '--la-sidebar-border': 'rgba(200, 88, 135, 0.18)',

  '--la-card-tint-rgb': '200 88 135',
  '--la-card-border-rgb': '200 88 135',
  '--la-card-surface-95': 'rgba(255, 247, 249, 0.95)',
  '--la-card-surface-90': 'rgba(250, 241, 245, 0.9)',
  '--la-card-muted-surface': 'rgba(245, 231, 237, 0.92)',

  '--la-match-card-win-bg': 'rgba(118, 171, 233, 0.24)',
  '--la-match-card-loss-bg': 'rgba(213, 88, 129, 0.24)',
  '--la-match-card-neutral-bg': 'rgba(200, 88, 135, 0.16)',

  '--la-selection-control-ring': 'rgba(255, 111, 167, 0.46)',
  '--la-switch-glow': 'rgba(255, 111, 167, 0.35)',

  '--la-tooltip-bg': 'rgba(255, 247, 251, 0.98)',
  '--la-tooltip-text': 'rgba(92, 37, 57, 0.92)'
}

export const sakuraLight: ThemePreset = {
  colors,
  overrides: {
    common: {
      bodyColor: colors['--la-color-bg-primary'],
      cardColor: '#fffafb',
      modalColor: '#fff6f8',
      tableColor: '#fff6f8',
      popoverColor: '#fffafbf5',
      primaryColor: accent,
      primaryColorHover: '#c24b74',
      primaryColorPressed: '#aa3d63',
      infoColor: '#d45a86',
      infoColorHover: '#c24b74',
      infoColorPressed: '#aa3d63',
      successColor: '#7b9a55',
      warningColor: '#be731a',
      errorColor: '#cb4b6a',
      textColorBase: colors['--la-color-text-primary'],
      textColor1: colors['--la-color-text-primary'],
      textColor2: 'rgba(76, 69, 78, 0.82)',
      textColor3: 'rgba(108, 99, 109, 0.72)',
      textColorDisabled: 'rgba(108, 99, 109, 0.4)',
      placeholderColor: 'rgba(108, 99, 109, 0.52)',
      borderColor: 'rgba(200, 88, 135, 0.24)',
      dividerColor: 'rgba(200, 88, 135, 0.16)',
      inputColor: 'rgba(200, 88, 135, 0.08)',
      hoverColor: 'rgba(212, 90, 134, 0.12)',
      pressedColor: 'rgba(212, 90, 134, 0.18)'
    },
    Notification: {
      color: '#fff8f9f2'
    },
    Card: {
      color: '#0000',
      colorModal: '#fff6f8',
      borderColor: 'rgba(200, 88, 135, 0.24)',
      borderColorModal: 'rgba(200, 88, 135, 0.24)'
    },
    Button: {
      textColorPrimary: colors['--la-color-on-accent'],
      textColorHoverPrimary: colors['--la-color-on-accent'],
      textColorPressedPrimary: colors['--la-color-on-accent']
    },
    Radio: {
      buttonColorActive: accent
    },
    ...popupOverrides(colors),
    Dropdown: {
      color: '#fffafbf5'
    }
  }
}

const darkAccent = '#f1a1bf'

const darkColors = {
  '--la-color-accent': darkAccent,
  '--la-color-on-accent': '#301620',
  '--la-color-bg-primary': '#211b20',
  '--la-color-text-primary': '#f4e9ee',
  '--la-color-link': darkAccent,
  '--la-scrollbar-thumb': '#69515f',
  '--la-scrollbar-thumb-hover': '#896979',
  '--la-select-menu-bg': '#362b33',
  '--la-message-bg': '#382b33',
  '--la-popconfirm-bg': '#31262d',
  '--la-popover-border': 'rgba(213, 154, 178, 0.28)',

  '--la-sidebar-bg': 'rgba(39, 30, 37, 0.72)',
  '--la-sidebar-border': 'rgba(213, 154, 178, 0.22)',
  '--la-card-tint-rgb': '213 154 178',
  '--la-card-border-rgb': '185 142 161',
  '--la-card-surface-95': 'rgba(47, 37, 44, 0.95)',
  '--la-card-surface-90': 'rgba(52, 41, 48, 0.90)',
  '--la-card-muted-surface': 'rgba(60, 47, 56, 0.92)',

  '--la-match-card-win-bg': 'rgba(73, 140, 176, 0.25)',
  '--la-match-card-loss-bg': 'rgba(196, 85, 88, 0.24)',
  '--la-match-card-neutral-bg': 'rgba(150, 117, 135, 0.16)',
  '--la-selection-control-ring': 'rgba(241, 161, 191, 0.44)',
  '--la-switch-glow': 'rgba(241, 161, 191, 0.30)',
  '--la-tooltip-bg': '#42343e',
  '--la-tooltip-text': '#f6e8ef'
}

export const sakuraDark: ThemePreset = {
  colors: darkColors,
  overrides: {
    common: {
      bodyColor: darkColors['--la-color-bg-primary'],
      cardColor: '#30262d',
      modalColor: darkColors['--la-popconfirm-bg'],
      tableColor: '#2b2329',
      popoverColor: darkColors['--la-select-menu-bg'],
      primaryColor: darkAccent,
      primaryColorHover: '#f7b8cf',
      primaryColorPressed: '#da88a8',
      infoColor: darkAccent,
      infoColorHover: '#f7b8cf',
      infoColorPressed: '#da88a8',
      successColor: '#99ccab',
      warningColor: '#edc082',
      errorColor: '#ff938f',
      textColorBase: darkColors['--la-color-text-primary'],
      textColor1: darkColors['--la-color-text-primary'],
      textColor2: '#dfcfd8',
      textColor3: '#bca9b4',
      textColorDisabled: '#8d7a85',
      placeholderColor: '#ad96a3',
      borderColor: darkColors['--la-popover-border'],
      dividerColor: 'rgba(213, 154, 178, 0.16)',
      inputColor: 'rgba(213, 154, 178, 0.10)',
      hoverColor: 'rgba(241, 161, 191, 0.12)',
      pressedColor: 'rgba(241, 161, 191, 0.18)'
    },
    Notification: { color: darkColors['--la-message-bg'] },
    Card: {
      color: '#0000',
      colorModal: darkColors['--la-popconfirm-bg'],
      borderColor: darkColors['--la-popover-border'],
      borderColorModal: darkColors['--la-popover-border']
    },
    Button: {
      textColorPrimary: darkColors['--la-color-on-accent'],
      textColorHoverPrimary: darkColors['--la-color-on-accent'],
      textColorPressedPrimary: darkColors['--la-color-on-accent']
    },
    Radio: { buttonColorActive: darkAccent },
    ...popupOverrides(darkColors),
    Dropdown: { color: darkColors['--la-select-menu-bg'] }
  }
}
