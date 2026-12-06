import plugin from 'tailwindcss/plugin'

import { APP_THEME_IDS, getThemeColorTheme } from '../../shared/types/app-theme.ts'
import { getNaiveUiTheme } from './presets/base.ts'
import { themePresets } from './presets/index.ts'

export default plugin(({ addBase }) => {
  for (const id of APP_THEME_IDS) {
    const preset = themePresets[id]
    const mode = getThemeColorTheme(id)
    const common = { ...getNaiveUiTheme(mode).common, ...preset.overrides?.common }

    addBase({
      [`:root[data-theme-id="${id}"]`]: {
        colorScheme: mode,
        '--la-color-accent-hover': common.primaryColorHover,
        '--la-color-accent-pressed': common.primaryColorPressed,
        ...preset.colors
      }
    })
  }
})
