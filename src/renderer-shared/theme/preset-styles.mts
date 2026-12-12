import plugin from 'tailwindcss/plugin'

import { THEME_PALETTES } from '../../shared/types/app-theme.ts'
import { getNaiveUiTheme } from './presets/base.ts'
import { themePresets } from './presets/index.ts'

export default plugin(({ addBase }) => {
  for (const [id, family] of Object.entries(THEME_PALETTES)) {
    for (const mode of ['light', 'dark'] as const) {
      const palette = family[mode]
      if (!palette) {
        continue
      }

      const preset = themePresets[palette]
      const common = { ...getNaiveUiTheme(mode).common, ...preset.overrides?.common }

      addBase({
        [`:root[data-theme-id="${id}"][data-theme="${mode}"]`]: {
          colorScheme: mode,
          '--la-color-accent-hover': common.primaryColorHover,
          '--la-color-accent-pressed': common.primaryColorPressed,
          ...preset.colors
        }
      })
    }
  }
})
