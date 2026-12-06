<template>
  <div
    class="grid grid-cols-3"
    :class="large ? 'gap-3 text-sm' : 'gap-2 text-xs'"
    role="group"
    :aria-label="t('settings.app.basic.theme.appearance')"
  >
    <button
      v-for="sample in samples"
      :key="sample.mode"
      type="button"
      class="sample"
      :class="large ? 'min-w-26' : 'min-w-17'"
      :aria-pressed="sample.mode === mode"
      :disabled="sample.disabled"
      @click="emit('select', sample.mode)"
    >
      <span
        class="preview"
        :class="[large ? 'h-16' : 'h-11', { unavailable: !sample.colors }]"
        :style="sample.colors"
        aria-hidden="true"
      >
        <span class="bar"></span>
        <span class="sidebar"></span>
        <span class="lines"></span>
      </span>
      {{ t(`settings.app.basic.theme.modes.${sample.mode}`) }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { themePresets } from '@renderer-shared/theme/presets'
import {
  type AppColorTheme,
  type AppThemeId,
  THEME_MODES,
  THEME_PALETTES,
  type ThemeMode,
  getFixedThemeMode
} from '@shared/types/app-theme'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

const props = defineProps<{
  themeId: AppThemeId
  mode: ThemeMode
  systemMode: AppColorTheme
  large?: boolean
}>()
const emit = defineEmits<{ select: [mode: ThemeMode] }>()

const { t } = useTranslation()

const samples = computed(() => {
  const family = THEME_PALETTES[props.themeId]
  const fixedMode = getFixedThemeMode(props.themeId)
  const systemMode = props.systemMode

  return THEME_MODES.map((mode) => {
    const palette =
      mode === 'system' ? (family[systemMode] ?? THEME_PALETTES.classic[systemMode]) : family[mode]
    const colors = palette && themePresets[palette].colors

    return {
      mode,
      disabled: !!fixedMode && fixedMode !== mode,
      colors: colors
        ? {
            '--la-theme-sample-bg': colors['--la-color-bg-primary'],
            '--la-theme-sample-surface': colors['--la-select-menu-bg'],
            '--la-theme-sample-accent': colors['--la-color-accent'],
            '--la-theme-sample-ink': colors['--la-color-text-primary']
          }
        : undefined
    }
  })
})
</script>

<style scoped>
.sample {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 2px 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--la-color-text-primary);
  font: inherit;
  line-height: 1.4;
  cursor: pointer;
}

.preview {
  box-sizing: border-box;
  display: grid;
  grid-template: 20% 1fr / 20% 1fr;
  width: 100%;
  overflow: hidden;
  border: 2px solid color-mix(in srgb, var(--la-color-line) 12%, transparent);
  border-radius: 4px;
  background: var(--la-theme-sample-bg);
  transition: border-color 150ms ease-out;
}

.bar,
.sidebar {
  background: var(--la-theme-sample-surface);
}

.bar {
  grid-column: span 2;
  border-bottom: 1px solid color-mix(in srgb, var(--la-theme-sample-ink) 12%, transparent);
}

.sidebar::before,
.lines::before,
.lines::after {
  display: block;
  content: '';
  background: var(--la-theme-sample-accent);
}

.sidebar::before {
  width: 3px;
  height: 9px;
  margin-top: 5px;
}

.lines {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  padding-inline: 10%;
}

.lines::before,
.lines::after {
  width: 72%;
  height: 4px;
  border-radius: 1px;
}

.lines::after {
  width: 48%;
  background: var(--la-theme-sample-ink);
  opacity: 0.34;
}

.sample[aria-pressed='true'] .preview,
.sample:enabled:hover .preview,
.sample:focus-visible .preview {
  border-color: var(--la-color-accent);
}

.sample:focus-visible {
  outline: none;
}

.sample:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  .preview {
    transition: none;
  }
}

.unavailable {
  background: repeating-linear-gradient(
    135deg,
    var(--la-color-control-hover) 0 4px,
    transparent 4px 8px
  );
}

.unavailable > * {
  visibility: hidden;
}
</style>
