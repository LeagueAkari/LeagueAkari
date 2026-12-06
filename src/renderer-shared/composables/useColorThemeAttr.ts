import { type AppThemeId, getThemeColorTheme } from '@shared/types/app-theme'
import { MaybeRefOrGetter, toValue, watchEffect } from 'vue'

export function useColorThemeAttr(themeId: MaybeRefOrGetter<AppThemeId>) {
  watchEffect(() => {
    const id = toValue(themeId)
    const root = document.documentElement

    root.dataset.theme = getThemeColorTheme(id)
    root.dataset.themeId = id
  })
}
