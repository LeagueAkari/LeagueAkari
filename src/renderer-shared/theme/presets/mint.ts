import { type ThemePreset, popupOverrides } from './base.ts'
import { createColorPreset } from './color-preset.ts'

export const mintDark = createColorPreset({
  accent: '#85d8b9',
  accentHover: '#a4e7ce',
  accentPressed: '#66bc9c',
  onAccent: '#102d24',

  background: '#15231f',
  surface: '#20322c',
  raised: '#2a4038',
  sidebar: '#192b25',
  text: '#e7f4ed',
  secondaryText: '#c7ded2',
  mutedText: '#a2b9ad',
  tint: [117, 174, 149],

  success: '#bbd88f',
  warning: '#ebc17e',
  error: '#fa9c9c',
  win: '#68a7d0',
  loss: '#d5778b'
})

const accent = '#248873'

const colors = {
  '--la-color-accent': accent,
  '--la-color-on-accent': '#f8fffb',
  '--la-color-bg-primary': '#f3f8f5',
  '--la-color-text-primary': 'rgba(33, 45, 42, 0.94)',
  '--la-color-link': accent,
  '--la-scrollbar-thumb': '#8dcab1',
  '--la-scrollbar-thumb-hover': '#63ac8d',
  '--la-select-menu-bg': '#fbfdfc',
  '--la-message-bg': '#eef4f1',
  '--la-popconfirm-bg': '#f6faf7',
  '--la-popover-border': 'rgba(50, 142, 108, 0.24)',

  '--la-sidebar-bg': 'rgba(225, 235, 230, 0.58)',
  '--la-sidebar-border': 'rgba(50, 142, 108, 0.18)',

  '--la-card-tint-rgb': '50 142 108',
  '--la-card-border-rgb': '50 142 108',
  '--la-card-surface-95': 'rgba(250, 252, 251, 0.95)',
  '--la-card-surface-90': 'rgba(243, 248, 245, 0.9)',
  '--la-card-muted-surface': 'rgba(231, 238, 234, 0.92)',

  '--la-match-card-win-bg': 'rgba(89, 159, 214, 0.24)',
  '--la-match-card-loss-bg': 'rgba(215, 104, 131, 0.22)',
  '--la-match-card-neutral-bg': 'rgba(50, 142, 108, 0.18)',

  '--la-selection-control-ring': 'rgba(72, 170, 127, 0.46)',
  '--la-switch-glow': 'rgba(72, 170, 127, 0.32)',

  '--la-tooltip-bg': 'rgba(242, 252, 247, 0.98)',
  '--la-tooltip-text': 'rgba(23, 83, 58, 0.92)'
}

export const mint: ThemePreset = {
  colors,
  overrides: {
    common: {
      bodyColor: colors['--la-color-bg-primary'],
      cardColor: '#fbfdfc',
      modalColor: '#f6faf7',
      tableColor: '#f6faf7',
      popoverColor: '#f6faf7f5',
      primaryColor: accent,
      primaryColorHover: '#1c775f',
      primaryColorPressed: '#165f4d',
      infoColor: '#248873',
      infoColorHover: '#1c775f',
      infoColorPressed: '#165f4d',
      successColor: '#5c9e4f',
      warningColor: '#b07622',
      errorColor: '#c85d79',
      textColorBase: colors['--la-color-text-primary'],
      textColor1: colors['--la-color-text-primary'],
      textColor2: 'rgba(58, 70, 67, 0.84)',
      textColor3: 'rgba(92, 104, 101, 0.74)',
      textColorDisabled: 'rgba(92, 104, 101, 0.4)',
      placeholderColor: 'rgba(92, 104, 101, 0.52)',
      borderColor: 'rgba(50, 142, 108, 0.24)',
      dividerColor: 'rgba(50, 142, 108, 0.16)',
      inputColor: 'rgba(50, 142, 108, 0.08)',
      hoverColor: 'rgba(36, 136, 115, 0.1)',
      pressedColor: 'rgba(36, 136, 115, 0.16)'
    },
    Notification: {
      color: '#f6f8f7f2'
    },
    Card: {
      color: '#0000',
      colorModal: '#fbfdfc',
      borderColor: 'rgba(50, 142, 108, 0.24)',
      borderColorModal: 'rgba(50, 142, 108, 0.24)'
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
      color: '#f6faf7f5'
    }
  }
}
