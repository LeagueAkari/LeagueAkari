import {
  APP_THEME_IDS,
  type AppThemeSetting,
  DEFAULT_THEME,
  THEME_MODES,
  getFixedThemeMode
} from '@shared/types/app-theme'
import { z } from 'zod'

import type { SettingConfig } from '../setting-factory'

const schema = z
  .object({ themeId: z.enum(APP_THEME_IDS), mode: z.enum(THEME_MODES) })
  .refine(({ themeId, mode }) => {
    const fixedMode = getFixedThemeMode(themeId)
    return !fixedMode || fixedMode === mode
  })

export const themeSetting: SettingConfig<AppThemeSetting> = {
  default: DEFAULT_THEME,
  restore: ({ value, defaultValue }) => schema.safeParse(value).data ?? defaultValue,
  transform: ({ value }) => schema.parse(value)
}
