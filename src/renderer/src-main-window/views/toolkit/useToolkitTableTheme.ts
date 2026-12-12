import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import { isCustomTheme } from '@shared/types/app-theme'
import { computed } from 'vue'

export function useToolkitTableTheme(kind: 'claim' | 'friend') {
  const app = useAppCommonStore()
  const overrides = {
    thColor: `var(--la-toolkit-${kind}-header)`,
    tdColor: `var(--la-toolkit-${kind}-row)`
  }

  return computed(() => (isCustomTheme(app.settings.theme.themeId) ? undefined : overrides))
}
