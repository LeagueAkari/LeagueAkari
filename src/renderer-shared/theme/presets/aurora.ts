import { type ThemePreset, popupOverrides } from './base.ts'
import { createColorPreset } from './color-preset.ts'

export const auroraLight = createColorPreset({
  accent: '#7047a8',
  accentHover: '#5f3996',
  accentPressed: '#503180',
  onAccent: '#ffffff',

  background: '#f3f0f8',
  surface: '#faf7fe',
  raised: '#fdfbff',
  sidebar: '#e5dfef',
  text: '#342c43',
  secondaryText: '#514561',
  mutedText: '#6b5d79',
  tint: [136, 113, 170],

  success: '#216e78',
  warning: '#925d19',
  error: '#ad4069',
  win: '#4299a7',
  loss: '#be6491'
})

const accent = '#c1a8ff'

const colors = {
  '--la-color-accent': accent,
  '--la-color-on-accent': '#17122d',
  '--la-color-bg-primary': '#1e1b30',
  '--la-color-text-primary': '#f3f2f8',
  '--la-color-link': accent,
  '--la-scrollbar-thumb': '#524681',
  '--la-scrollbar-thumb-hover': '#6859a1',
  '--la-select-menu-bg': '#2d2a42f6',
  '--la-message-bg': '#29273d',
  '--la-popconfirm-bg': '#25233af5',
  '--la-popover-border': 'rgba(167, 149, 226, 0.28)',

  '--la-sidebar-bg': 'rgba(31, 29, 47, 0.56)',
  '--la-sidebar-border': 'rgba(167, 149, 226, 0.22)',

  '--la-card-tint-rgb': '167 149 226',
  '--la-card-border-rgb': '167 149 226',
  '--la-card-surface-95': 'rgba(41, 39, 60, 0.95)',
  '--la-card-surface-90': 'rgba(45, 42, 66, 0.9)',
  '--la-card-muted-surface': 'rgba(53, 50, 72, 0.9)',

  '--la-match-card-win-bg': 'rgba(55, 151, 179, 0.24)',
  '--la-match-card-loss-bg': 'rgba(190, 73, 125, 0.24)',
  '--la-match-card-neutral-bg': 'rgba(104, 91, 153, 0.18)',

  '--la-selection-control-ring': 'rgba(172, 145, 255, 0.46)',
  '--la-switch-glow': 'rgba(172, 145, 255, 0.35)'
}

export const aurora: ThemePreset = {
  colors,
  overrides: {
    common: {
      bodyColor: colors['--la-color-bg-primary'],
      cardColor: '#2d2a42',
      modalColor: '#25233a',
      tableColor: '#25233a',
      popoverColor: '#25233af5',
      primaryColor: accent,
      primaryColorHover: '#ac8af5',
      primaryColorPressed: '#956ce3',
      infoColor: '#c1a8ff',
      infoColorHover: '#ac8af5',
      infoColorPressed: '#956ce3',
      successColor: '#67c2d4',
      warningColor: '#f0bb6d',
      errorColor: '#ff8eb9',
      textColorBase: colors['--la-color-text-primary'],
      textColor1: colors['--la-color-text-primary'],
      textColor2: 'rgba(243, 242, 248, 0.9)',
      textColor3: 'rgba(201, 201, 210, 0.9)',
      textColorDisabled: 'rgba(201, 201, 210, 0.46)',
      placeholderColor: 'rgba(201, 201, 210, 0.66)',
      borderColor: 'rgba(167, 149, 226, 0.28)',
      dividerColor: 'rgba(167, 149, 226, 0.18)',
      inputColor: 'rgba(167, 149, 226, 0.14)',
      hoverColor: 'rgba(193, 168, 255, 0.12)',
      pressedColor: 'rgba(193, 168, 255, 0.18)'
    },
    Notification: {
      color: '#2d2a42f2'
    },
    Card: {
      color: '#0000',
      colorModal: '#2d2a42',
      borderColor: 'rgba(167, 149, 226, 0.28)',
      borderColorModal: 'rgba(167, 149, 226, 0.28)'
    },
    Button: {
      textColorPrimary: colors['--la-color-on-accent'],
      textColorHoverPrimary: colors['--la-color-on-accent'],
      textColorPressedPrimary: colors['--la-color-on-accent']
    },
    Switch: {
      railColorActive: accent
    },
    ...popupOverrides(colors),
    Dropdown: {
      color: '#25233af5'
    }
  }
}
