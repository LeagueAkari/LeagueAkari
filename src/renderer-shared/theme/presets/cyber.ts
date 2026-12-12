import { type ThemePreset, popupOverrides } from './base.ts'

const accent = '#dfff00'

const colors = {
  '--la-color-accent': accent,
  '--la-color-on-accent': '#000000',
  '--la-color-bg-primary': '#050505',
  '--la-color-text-primary': 'rgba(244, 255, 230, 0.96)',
  '--la-color-link': accent,
  '--la-scrollbar-thumb': '#889900',
  '--la-scrollbar-thumb-hover': accent,
  '--la-select-menu-bg': '#0d0d0df6',
  '--la-message-bg': '#0d0d0d',
  '--la-popconfirm-bg': '#0a0a0af4',
  '--la-popover-border': 'rgba(223, 255, 0, 0.35)',

  '--la-sidebar-bg': 'rgba(0, 0, 0, 0.88)',
  '--la-sidebar-border': 'rgba(223, 255, 0, 0.2)',

  '--la-card-tint-rgb': '223 255 0',
  '--la-card-border-rgb': '223 255 0',
  '--la-card-surface-95': 'rgba(15, 15, 15, 0.96)',
  '--la-card-surface-90': 'rgba(20, 20, 20, 0.92)',
  '--la-card-muted-surface': 'rgba(28, 28, 28, 0.92)',

  '--la-match-card-win-bg': 'rgba(46, 130, 168, 0.24)',
  '--la-match-card-loss-bg': 'rgba(178, 74, 91, 0.24)',
  '--la-match-card-neutral-bg': 'rgba(142, 162, 0, 0.18)',

  '--la-selection-control-ring': 'rgba(223, 255, 0, 0.46)',
  '--la-switch-glow': 'rgba(223, 255, 0, 0.34)'
}

export const cyber: ThemePreset = {
  colors,
  overrides: {
    common: {
      bodyColor: '#000000',
      cardColor: '#0c0c0c',
      modalColor: '#0a0a0a',
      tableColor: '#0a0a0a',
      popoverColor: '#0a0a0af5',
      primaryColor: accent,
      primaryColorHover: '#eaff4d',
      primaryColorPressed: '#b9d200',
      primaryColorSuppl: 'rgba(223, 255, 0, 0.16)',
      infoColor: '#dfff00',
      infoColorHover: '#eaff4d',
      infoColorPressed: '#b9d200',
      infoColorSuppl: 'rgba(223, 255, 0, 0.16)',
      successColor: '#39ff14',
      successColorHover: '#61ff43',
      successColorPressed: '#2ecb10',
      successColorSuppl: 'rgba(57, 255, 20, 0.16)',
      warningColor: '#ffea00',
      warningColorHover: '#fff14d',
      warningColorPressed: '#d4c300',
      warningColorSuppl: 'rgba(255, 234, 0, 0.16)',
      errorColor: '#ff003c',
      errorColorHover: '#ff3363',
      errorColorPressed: '#d40032',
      errorColorSuppl: 'rgba(255, 0, 60, 0.16)',
      textColorBase: colors['--la-color-text-primary'],
      textColor1: '#dfff00',
      textColor2: 'rgba(244, 255, 240, 0.9)',
      textColor3: 'rgba(200, 220, 200, 0.8)',
      textColorDisabled: 'rgba(200, 220, 200, 0.4)',
      placeholderColor: 'rgba(200, 220, 200, 0.6)',
      iconColor: '#dfff00',
      iconColorHover: '#eaff4d',
      borderColor: 'rgba(223, 255, 0, 0.35)',
      dividerColor: 'rgba(223, 255, 0, 0.18)',
      inputColor: 'rgba(223, 255, 0, 0.08)',
      actionColor: 'rgba(223, 255, 0, 0.05)',
      hoverColor: 'rgba(223, 255, 0, 0.1)',
      pressedColor: 'rgba(223, 255, 0, 0.16)',
      buttonColor2: 'rgba(223, 255, 0, 0.08)',
      buttonColor2Hover: 'rgba(223, 255, 0, 0.14)',
      buttonColor2Pressed: 'rgba(223, 255, 0, 0.1)'
    },
    Notification: {
      color: '#0c0c0cf2'
    },
    Card: {
      color: '#0000',
      colorModal: '#0c0c0c',
      borderColor: 'rgba(223, 255, 0, 0.25)',
      borderColorModal: 'rgba(223, 255, 0, 0.3)'
    },
    Button: {
      colorSecondary: 'rgba(223, 255, 0, 0.08)',
      colorSecondaryHover: 'rgba(223, 255, 0, 0.16)',
      colorSecondaryPressed: 'rgba(223, 255, 0, 0.12)',
      border: '1px solid rgba(223, 255, 0, 0.3)',
      borderHover: '1px solid rgba(223, 255, 0, 0.45)',
      borderPressed: '1px solid rgba(223, 255, 0, 0.35)',
      textColor: 'rgba(244, 247, 250, 0.92)',
      textColorHover: '#ffffff',
      textColorPressed: 'rgba(244, 247, 250, 0.9)',
      textColorPrimary: colors['--la-color-on-accent'],
      textColorHoverPrimary: colors['--la-color-on-accent'],
      textColorPressedPrimary: colors['--la-color-on-accent']
    },
    Switch: {
      railColor: 'rgba(223, 255, 0, 0.2)',
      railColorActive: accent,
      buttonColor: '#f2ff80',
      iconColor: '#000000',
      textColor: 'rgba(223, 255, 0, 0.92)',
      loadingColor: '#f2ff80',
      buttonBoxShadow: '0 0 0 1px rgba(0, 0, 0, 0.42)'
    },
    Checkbox: {
      color: 'rgba(223, 255, 0, 0.08)',
      border: '1px solid rgba(223, 255, 0, 0.3)',
      checkMarkColor: '#000000',
      textColor: 'rgba(244, 247, 250, 0.92)',
      boxShadowFocus: '0 0 0 2px rgba(223, 255, 0, 0.24)'
    },
    Radio: {
      color: 'rgba(223, 255, 0, 0.2)',
      colorActive: accent,
      buttonColor: 'rgba(223, 255, 0, 0.08)',
      buttonBorderColor: 'rgba(223, 255, 0, 0.3)',
      buttonTextColor: 'rgba(244, 247, 250, 0.92)',
      buttonTextColorActive: '#000000'
    },
    ...popupOverrides(colors),
    Dropdown: {
      color: '#0a0a0af5'
    }
  }
}
