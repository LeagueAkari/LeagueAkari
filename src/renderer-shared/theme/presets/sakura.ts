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

export const sakura: ThemePreset = {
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
