import { type ThemePreset, popupOverrides } from './base.ts'
import { createColorPreset } from './color-preset.ts'

export const butterDark = createColorPreset({
  accent: '#e9c17a',
  accentHover: '#f6d79a',
  accentPressed: '#d3a960',
  onAccent: '#302419',

  background: '#242019',
  surface: '#302a21',
  raised: '#3c3427',
  sidebar: '#2a241b',
  text: '#f5ece0',
  secondaryText: '#dfd1bd',
  mutedText: '#bfae97',
  tint: [197, 165, 116],

  success: '#a6ca92',
  warning: '#ffac70',
  error: '#fa9994',
  win: '#6da8c7',
  loss: '#d87a79'
})

const accent = '#c27f22'

const colors = {
  '--la-color-accent': accent,
  '--la-color-on-accent': '#fffaf5',
  '--la-color-bg-primary': '#fdf7ea',
  '--la-color-text-primary': 'rgba(66, 57, 48, 0.93)',
  '--la-color-link': accent,
  '--la-scrollbar-thumb': '#e4b86e',
  '--la-scrollbar-thumb-hover': '#cf9a44',
  '--la-select-menu-bg': '#fdfbf7',
  '--la-message-bg': '#f9f0e2',
  '--la-popconfirm-bg': '#fcf6ed',
  '--la-popover-border': 'rgba(182, 121, 27, 0.24)',

  '--la-sidebar-bg': 'rgba(244, 236, 216, 0.58)',
  '--la-sidebar-border': 'rgba(182, 121, 27, 0.18)',

  '--la-card-tint-rgb': '182 121 27',
  '--la-card-border-rgb': '193 131 33',
  '--la-card-surface-95': 'rgba(250, 248, 240, 0.95)',
  '--la-card-surface-90': 'rgba(247, 243, 231, 0.9)',
  '--la-card-muted-surface': 'rgba(240, 234, 218, 0.92)',

  '--la-match-card-win-bg': 'rgba(89, 155, 211, 0.24)',
  '--la-match-card-loss-bg': 'rgba(215, 110, 123, 0.22)',
  '--la-match-card-neutral-bg': 'rgba(173, 122, 53, 0.18)',

  '--la-tooltip-bg': 'rgba(255, 247, 235, 0.98)',
  '--la-tooltip-text': 'rgba(75, 43, 8, 0.92)'
}

export const butter: ThemePreset = {
  colors,
  overrides: {
    common: {
      bodyColor: colors['--la-color-bg-primary'],
      cardColor: '#fdfbf7',
      modalColor: '#fcf6ed',
      tableColor: '#fcf6ed',
      popoverColor: '#fdfbf7',
      primaryColor: accent,
      primaryColorHover: '#ad6e18',
      primaryColorPressed: '#935b10',
      infoColor: '#c27f22',
      infoColorHover: '#ad6e18',
      infoColorPressed: '#935b10',
      successColor: '#859851',
      warningColor: '#ab6915',
      errorColor: '#cf5f67',
      textColorBase: colors['--la-color-text-primary'],
      textColor1: colors['--la-color-text-primary'],
      textColor2: 'rgba(89, 78, 68, 0.84)',
      textColor3: 'rgba(120, 107, 94, 0.76)',
      textColorDisabled: 'rgba(120, 107, 94, 0.4)',
      placeholderColor: 'rgba(120, 107, 94, 0.52)',
      borderColor: 'rgba(182, 121, 27, 0.24)',
      dividerColor: 'rgba(182, 121, 27, 0.16)',
      inputColor: 'rgba(182, 121, 27, 0.08)',
      hoverColor: 'rgba(194, 127, 34, 0.1)',
      pressedColor: 'rgba(194, 127, 34, 0.16)'
    },
    Notification: {
      color: '#fdf8eff2'
    },
    Card: {
      color: '#0000',
      colorModal: '#fcf6ed',
      borderColor: 'rgba(182, 121, 27, 0.24)',
      borderColorModal: 'rgba(182, 121, 27, 0.24)'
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
      color: '#fdfbf7'
    }
  }
}
