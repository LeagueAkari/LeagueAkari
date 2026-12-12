<template>
  <div class="theme-picker grid w-max min-w-0 grid-cols-[auto_auto] gap-3">
    <div class="grid gap-0.5" role="group" :aria-label="t('settings.app.basic.theme.label')">
      <NButton
        v-for="theme in themes"
        :key="theme.id"
        size="small"
        :quaternary="theme.id !== setting.themeId"
        :secondary="theme.id === setting.themeId"
        :type="theme.id === setting.themeId ? 'primary' : 'default'"
        :aria-pressed="theme.id === setting.themeId"
        class="justify-start!"
        @click="selectTheme(theme.id)"
      >
        <span
          class="border-la-line/30 mr-2 size-3 shrink-0 rounded-sm border"
          :style="{ background: theme.swatch }"
          aria-hidden="true"
        />
        {{ t(`settings.app.basic.theme.options.${theme.id}`) }}
      </NButton>
    </div>

    <div class="appearance">
      <div class="mb-3 font-semibold" :class="{ 'text-base': large }">
        {{ t(`settings.app.basic.theme.options.${setting.themeId}`) }}
      </div>
      <ThemeModeSamples
        :large="large"
        :theme-id="setting.themeId"
        :mode="setting.mode"
        :system-mode="store.systemMode"
        @select="selectMode"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useInstance } from '@renderer-shared/shards'
import { AppCommonRenderer } from '@renderer-shared/shards/app-common'
import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import { themePresets } from '@renderer-shared/theme/presets'
import {
  type AppThemeId,
  APP_THEME_IDS,
  THEME_PALETTES,
  type ThemeMode,
  getFixedThemeMode
} from '@shared/types/app-theme'
import { useTranslation } from 'i18next-vue'
import { NButton } from 'naive-ui'
import { computed } from 'vue'

import ThemeModeSamples from './ThemeModeSamples.vue'

defineProps<{ large?: boolean }>()

const { t } = useTranslation()
const app = useInstance(AppCommonRenderer)
const store = useAppCommonStore()

const setting = computed(() => store.settings.theme)

const selectMode = (mode: ThemeMode) => app.setTheme({ ...setting.value, mode })

const selectTheme = (themeId: AppThemeId) => {
  const mode = getFixedThemeMode(themeId) ?? setting.value.mode
  app.setTheme({ themeId, mode })
}

const themes = APP_THEME_IDS.map((id) => {
  const { light, dark } = THEME_PALETTES[id]
  const lightColor = light && themePresets[light].colors['--la-color-accent']
  const darkColor = dark ? themePresets[dark].colors['--la-color-accent'] : undefined
  const swatch =
    lightColor && darkColor
      ? `linear-gradient(135deg, ${lightColor} 50%, ${darkColor} 50%)`
      : lightColor || darkColor

  return { id, swatch }
})
</script>

<style scoped>
.appearance {
  min-width: 0;
  padding: 4px 0 0 12px;
  border-inline-start: 1px solid color-mix(in srgb, var(--la-color-line) 15%, transparent);
}
</style>
