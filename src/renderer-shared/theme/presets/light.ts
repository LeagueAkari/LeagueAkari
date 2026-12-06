import { lightTheme } from 'naive-ui'

import { type ThemePreset, popupOverrides } from './base.ts'

const modalColor = '#f5f5f6'

const colors = {
  '--la-color-accent': lightTheme.common.primaryColor,
  '--la-color-on-accent': lightTheme.common.baseColor,
  '--la-secondary-titlebar-active-tab': 'var(--color-blue-600)',
  '--la-color-text-selection': '#c0c0c050',
  '--la-color-text-selection-solid': '#c0c0c0',
  '--la-window-controls-close-hover': '#c20000',
  '--la-window-controls-hover': 'rgb(0 0 0 / 16.2%)',
  '--la-color-control-hover': 'rgb(0 0 0 / 15%)',
  '--la-color-control-pressed': 'rgb(0 0 0 / 10%)',
  '--la-color-tint': 'black',
  '--la-color-line': 'black',
  '--la-color-bg-primary': '#f3f3f4',
  '--la-color-text-primary': 'rgba(0, 0, 0, 0.86)',
  '--la-color-link': 'rgb(88, 124, 102)',
  '--la-scrollbar-thumb': '#c0c0c0',
  '--la-scrollbar-thumb-hover': '#a0a0a0',
  '--la-select-menu-bg': '#fafafa',
  '--la-message-bg': '#f7f7f8',
  '--la-popconfirm-bg': modalColor,
  '--la-popover-border': 'rgba(0, 0, 0, 0.2)',
  '--la-tooltip-bg': 'rgba(34, 34, 41, 0.94)',
  '--la-tooltip-text': '#f7f7fa',
  '--la-toolkit-claim-header': 'rgb(15 23 42 / 4%)',
  '--la-toolkit-claim-row': 'rgb(15 23 42 / 2%)',
  '--la-toolkit-friend-header': 'var(--la-toolkit-claim-header)',
  '--la-toolkit-friend-row': 'var(--la-toolkit-claim-row)',

  '--la-search-button-text': 'rgb(0 0 0 / 66%)',
  '--la-search-button-text-hover': 'rgb(0 0 0 / 76%)',
  '--la-search-button-border': 'rgb(0 0 0 / 18%)',
  '--la-search-button-border-hover': 'rgb(0 0 0 / 28%)',
  '--la-search-button-border-focus': 'color-mix(in oklch, var(--la-color-link) 70%, transparent)',
  '--la-search-button-bg': 'rgb(0 0 0 / 6%)',
  '--la-search-button-bg-hover': 'var(--la-search-button-bg)',
  '--la-search-button-bg-pressed': 'rgb(0 0 0 / 9%)',
  '--la-search-button-shortcut-text':
    'color-mix(in srgb, var(--la-color-foreground) 46%, transparent)',
  '--la-search-button-shortcut-border': 'rgb(0 0 0 / 12%)',
  '--la-search-button-shortcut-bg': 'rgb(255 255 255 / 38%)',

  '--la-sidebar-bg': 'rgba(160, 160, 166, 0.22)',
  '--la-sidebar-border': 'transparent',
  '--la-sidebar-indicator': '#1ea90c',
  '--la-sidebar-item-hover': 'rgb(0 0 0 / 5%)',
  '--la-sidebar-item-active': 'rgb(0 0 0 / 8%)',

  '--la-card-tint-rgb': '22 26 33',
  '--la-card-border-rgb': '22 26 33',
  '--la-card-surface-95': 'rgba(247, 248, 250, 0.95)',
  '--la-card-surface-90': 'rgba(247, 248, 250, 0.9)',
  '--la-card-muted-surface': 'rgba(229, 231, 235, 0.9)',

  '--la-match-card-win-bg': 'rgba(96, 165, 250, 0.35)',
  '--la-match-card-loss-bg': 'rgba(239, 68, 68, 0.3)',
  '--la-match-card-neutral-bg': 'rgba(168, 168, 168, 0.24)',
  '--la-player-history-loss-bg': 'rgb(243 73 72 / 30%)',
  '--la-player-history-neutral-bg': 'rgb(200 200 200 / 45%)'
}

export const light: ThemePreset = {
  colors,
  overrides: {
    common: { modalColor },
    Card: {
      color: 'transparent',
      borderColor: 'rgba(0, 0, 0, 0.1)',
      borderColorModal: 'rgba(0, 0, 0, 0.16)'
    },
    ...popupOverrides(colors)
  }
}
