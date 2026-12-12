import type { AppColorTheme, AppThemeId } from '@shared/types/app-theme'
import { MaybeRefOrGetter, toValue, watchEffect } from 'vue'

export function useColorThemeAttr(
  theme: MaybeRefOrGetter<{ themeId: AppThemeId; colorTheme: AppColorTheme }>
) {
  watchEffect(() => {
    const { themeId, colorTheme } = toValue(theme)
    const root = document.documentElement

    root.dataset.theme = colorTheme
    root.dataset.themeId = themeId
  })
}
