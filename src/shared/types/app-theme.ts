export const THEME_PALETTES = {
  classic: { light: 'light', dark: 'dark' },
  sakura: { light: 'sakuraLight', dark: 'sakuraDark' },
  butter: { light: 'butter', dark: 'butterDark' },
  mint: { light: 'mint', dark: 'mintDark' },
  graphite: { light: 'graphiteLight', dark: 'graphite' },
  cyber: { light: null, dark: 'cyber' },
  aurora: { light: 'auroraLight', dark: 'aurora' }
} as const

export type AppThemeId = keyof typeof THEME_PALETTES
export type AppColorTheme = 'light' | 'dark'

export const APP_THEME_IDS = Object.keys(THEME_PALETTES) as AppThemeId[]
export const THEME_MODES = ['system', 'light', 'dark'] as const
export type ThemeMode = (typeof THEME_MODES)[number]

export type ThemePalette = NonNullable<(typeof THEME_PALETTES)[AppThemeId][AppColorTheme]>

export interface AppThemeSetting {
  themeId: AppThemeId
  mode: ThemeMode
}

export const DEFAULT_THEME: AppThemeSetting = { themeId: 'classic', mode: 'dark' }

export function isCustomTheme(themeId: AppThemeId) {
  return themeId !== 'classic'
}

export function getFixedThemeMode(themeId: AppThemeId): AppColorTheme | undefined {
  const family = THEME_PALETTES[themeId]

  if (!family.dark) {
    return 'light'
  }

  if (!family.light) {
    return 'dark'
  }

  return undefined
}

export function resolveThemeSetting(setting: AppThemeSetting, systemMode: AppColorTheme) {
  const colorTheme = setting.mode === 'system' ? systemMode : setting.mode
  const family = THEME_PALETTES[setting.themeId]

  return { themeId: setting.themeId, colorTheme, palette: family[colorTheme]! }
}
