import type { ThemePalette } from '@shared/types/app-theme'
import merge from 'lodash/merge'
import { type GlobalThemeOverrides, dateEnUS, dateZhCN, enUS, zhCN } from 'naive-ui'

import { themePresets } from './presets'
import { baseOverrides, compactMessage } from './presets/base'

export { getNaiveUiTheme } from './presets/base'

export const NAIVE_UI_LOCALE_MAP = {
  'zh-CN': {
    dateLocale: dateZhCN,
    locale: zhCN
  },
  en: {
    dateLocale: dateEnUS,
    locale: enUS
  }
}

export function getNaiveUiLocale(locale: string) {
  return NAIVE_UI_LOCALE_MAP[locale as keyof typeof NAIVE_UI_LOCALE_MAP] || NAIVE_UI_LOCALE_MAP.en
}

export function getNaiveUiThemeOverrides(
  palette: ThemePalette,
  compactMessages = false
): GlobalThemeOverrides {
  return merge(
    {},
    baseOverrides,
    themePresets[palette].overrides,
    compactMessages ? { Message: compactMessage } : undefined
  )
}
