import { type ThemePreset, popupOverrides } from './base.ts'

interface Palette {
  accent: string
  accentHover: string
  accentPressed: string
  onAccent: string

  background: string
  surface: string
  raised: string
  sidebar: string
  text: string
  secondaryText: string
  mutedText: string
  tint: [number, number, number]

  success: string
  warning: string
  error: string
  win: string
  loss: string
}

export function createColorPreset(palette: Palette): ThemePreset {
  const tint = (alpha: number) => `rgba(${palette.tint.join(', ')}, ${alpha})`
  const border = tint(0.26)

  const colors = {
    '--la-color-bg-primary': palette.background,
    '--la-color-text-primary': palette.text,
    '--la-color-accent': palette.accent,
    '--la-color-on-accent': palette.onAccent,
    '--la-color-link': palette.accent,

    '--la-sidebar-bg': `${palette.sidebar}b8`,
    '--la-sidebar-border': tint(0.2),
    '--la-scrollbar-thumb': tint(0.46),
    '--la-scrollbar-thumb-hover': tint(0.7),
    '--la-card-tint-rgb': palette.tint.join(' '),
    '--la-card-border-rgb': palette.tint.join(' '),
    '--la-card-surface-95': `${palette.surface}f2`,
    '--la-card-surface-90': `${palette.surface}e6`,
    '--la-card-muted-surface': `${palette.sidebar}eb`,

    '--la-select-menu-bg': palette.raised,
    '--la-message-bg': palette.raised,
    '--la-popconfirm-bg': palette.surface,
    '--la-popover-border': border,
    '--la-tooltip-bg': palette.raised,
    '--la-tooltip-text': palette.text,

    '--la-match-card-win-bg': `${palette.win}3d`,
    '--la-match-card-loss-bg': `${palette.loss}3d`,
    '--la-match-card-neutral-bg': tint(0.18),
    '--la-selection-control-ring': `${palette.accent}70`,
    '--la-switch-glow': `${palette.accent}4d`
  }

  return {
    colors,
    overrides: {
      common: {
        bodyColor: palette.background,
        cardColor: palette.surface,
        modalColor: palette.surface,
        tableColor: palette.surface,
        popoverColor: palette.raised,

        primaryColor: palette.accent,
        primaryColorHover: palette.accentHover,
        primaryColorPressed: palette.accentPressed,
        primaryColorSuppl: palette.accentHover,
        infoColor: palette.accent,
        infoColorHover: palette.accentHover,
        infoColorPressed: palette.accentPressed,
        infoColorSuppl: palette.accentHover,
        successColor: palette.success,
        warningColor: palette.warning,
        errorColor: palette.error,

        textColorBase: palette.text,
        textColor1: palette.text,
        textColor2: palette.secondaryText,
        textColor3: palette.mutedText,
        textColorDisabled: `${palette.mutedText}80`,
        placeholderColor: palette.mutedText,
        borderColor: border,
        dividerColor: tint(0.16),
        inputColor: tint(0.08),
        hoverColor: tint(0.12),
        pressedColor: tint(0.18)
      },
      Card: { color: '#0000', colorModal: palette.surface, borderColor: border },
      Button: {
        textColorPrimary: palette.onAccent,
        textColorHoverPrimary: palette.onAccent,
        textColorPressedPrimary: palette.onAccent,
        textColorFocusPrimary: palette.onAccent
      },
      Checkbox: { checkMarkColor: palette.onAccent },
      Radio: { buttonColorActive: palette.accent, buttonTextColorActive: palette.onAccent },
      ...popupOverrides(colors)
    }
  }
}
