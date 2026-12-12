import type { ThemePalette } from '@shared/types/app-theme'

import { aurora, auroraLight } from './aurora.ts'
import type { ThemePreset } from './base'
import { butter, butterDark } from './butter.ts'
import { cyber } from './cyber.ts'
import { dark } from './dark.ts'
import { graphite, graphiteLight } from './graphite.ts'
import { light } from './light.ts'
import { mint, mintDark } from './mint.ts'
import { sakuraDark, sakuraLight } from './sakura.ts'

export const themePresets: Record<ThemePalette, ThemePreset> = {
  light,
  dark,
  graphite,
  graphiteLight,
  cyber,
  sakuraLight,
  sakuraDark,
  butter,
  butterDark,
  mint,
  mintDark,
  auroraLight,
  aurora
}
