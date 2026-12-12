import { darkTheme } from 'naive-ui'

import { type ThemePreset, popupOverrides } from './base.ts'

const popoverColor = '#1f1f1ffa'

const colors = {
  '--la-color-accent': darkTheme.common.primaryColor,
  '--la-color-on-accent': darkTheme.common.baseColor,
  '--la-secondary-titlebar-active-tab': 'var(--color-blue-400)',
  '--la-color-text-selection': '#c0c0c050',
  '--la-color-text-selection-solid': '#c0c0c0',
  '--la-window-controls-close-hover': '#e81123',
  '--la-window-controls-hover': 'rgb(255 255 255 / 20%)',
  '--la-color-control-hover': 'rgb(255 255 255 / 15%)',
  '--la-color-control-pressed': 'rgb(255 255 255 / 10%)',
  '--la-color-bg-primary': '#141416',
  '--la-draft-grid-line-color': 'rgb(0 0 0 / 52%)',
  '--la-color-text-primary': 'rgba(255, 255, 255, 0.86)',
  '--la-color-link': 'rgb(144, 198, 166)',
  '--la-scrollbar-thumb': '#4c4c4c',
  '--la-scrollbar-thumb-hover': '#626262',
  '--la-select-menu-bg': '#202024fa',
  '--la-message-bg': '#252529',
  '--la-popconfirm-bg': '#202024f5',
  '--la-popover-border': 'rgba(255, 255, 255, 0.2)',
  '--la-tooltip-bg': popoverColor,
  '--la-tooltip-text': darkTheme.common.textColor2,
  '--la-toolkit-claim-header': 'rgb(23 23 23 / 30%)',
  '--la-toolkit-claim-row': 'rgb(23 23 23 / 20%)',
  '--la-toolkit-friend-header': 'rgb(23 23 23 / 60%)',
  '--la-toolkit-friend-row': 'rgb(23 23 23 / 40%)',

  '--la-search-button-text': 'rgb(255 255 255 / 70%)',
  '--la-search-button-text-hover': 'rgb(255 255 255 / 90%)',
  '--la-search-button-border': 'rgb(255 255 255 / 20%)',
  '--la-search-button-border-hover': 'rgb(255 255 255 / 32%)',
  '--la-search-button-border-focus': 'color-mix(in oklch, var(--la-color-link) 70%, transparent)',
  '--la-search-button-bg': 'rgb(255 255 255 / 10%)',
  '--la-search-button-bg-hover': 'rgb(255 255 255 / 15%)',
  '--la-search-button-bg-pressed': 'rgb(255 255 255 / 12%)',
  '--la-search-button-shortcut-text':
    'color-mix(in srgb, var(--la-color-foreground) 46%, transparent)',
  '--la-search-button-shortcut-border': 'rgb(255 255 255 / 12%)',
  '--la-search-button-shortcut-bg': 'rgb(255 255 255 / 6%)',

  '--la-sidebar-bg': 'rgba(0, 0, 0, 0.26)',
  '--la-sidebar-border': 'transparent',
  '--la-sidebar-indicator': '#26dd0e',
  '--la-sidebar-item-hover': 'rgb(255 255 255 / 5%)',
  '--la-sidebar-item-active': 'rgb(255 255 255 / 5%)',

  '--la-card-tint-rgb': '255 255 255',
  '--la-card-border-rgb': '255 255 255',
  '--la-card-surface-95': 'rgba(20, 20, 22, 0.95)',
  '--la-card-surface-90': 'rgba(20, 20, 22, 0.9)',
  '--la-card-muted-surface': 'rgba(31, 31, 35, 0.88)',

  '--la-match-card-win-bg': 'rgba(37, 99, 235, 0.16)',
  '--la-match-card-loss-bg': 'rgba(190, 18, 60, 0.16)',
  '--la-match-card-neutral-bg': 'rgba(148, 163, 184, 0.12)',
  '--la-player-history-win-bg': 'rgb(59 130 246 / 25%)',
  '--la-player-history-loss-bg': 'rgb(243 73 72 / 25%)',
  '--la-player-history-neutral-bg': 'rgb(255 255 255 / 15%)'
}

export const dark: ThemePreset = {
  colors,
  overrides: {
    common: { modalColor: '#1e1e22' },
    Card: { color: 'transparent' },
    Notification: { color: '#313131fa' },
    Popover: { color: popoverColor },
    Dropdown: { color: popoverColor },
    ...popupOverrides(colors, false)
  }
}
