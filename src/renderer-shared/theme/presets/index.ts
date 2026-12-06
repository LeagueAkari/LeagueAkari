import type { AppThemeId } from '@shared/types/app-theme'

import { aurora } from './aurora.ts'
import type { ThemePreset } from './base'
import { butter } from './butter.ts'
import { cyber } from './cyber.ts'
import { dark } from './dark.ts'
import { graphite } from './graphite.ts'
import { light } from './light.ts'
import { mint } from './mint.ts'
import { sakura } from './sakura.ts'

export const themePresets: Record<AppThemeId, ThemePreset> = {
  light,
  dark,
  graphite,
  cyber,
  sakura,
  butter,
  mint,
  aurora
}
