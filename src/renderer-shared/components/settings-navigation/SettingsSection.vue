<template>
  <section
    ref="root"
    class="settings-section"
    :class="{
      'settings-section--no-bg': noBg,
      'settings-section--highlighted': highlighted || navigationHighlight
    }"
  >
    <header
      v-if="title || $slots.header || $slots.headerSuffix"
      class="settings-section-header"
      :class="{ 'settings-section-header--with-suffix': $slots.headerSuffix }"
    >
      <slot name="header">
        <span class="settings-section-title">{{ title }}</span>
      </slot>
      <div v-if="$slots.headerSuffix" class="settings-section-header-suffix">
        <slot name="headerSuffix" />
      </div>
    </header>
    <div class="settings-section-body">
      <slot />
    </div>
    <footer v-if="$slots.footer || footer" class="settings-section-footer">
      <slot name="footer">{{ footer }}</slot>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { inject, useTemplateRef, watch } from 'vue'

import { SettingsSectionScopeKey } from './section-scope/context'
import { useSettingsNavigationTarget } from './useSettingsNavigationTarget'

const { settingId, sectionId } = defineProps<{
  settingId?: string
  sectionId?: string
  noBg?: boolean
  title?: string
  footer?: string
  highlighted?: boolean
}>()

const root = useTemplateRef<HTMLElement>('root')
const navigationHighlight = useSettingsNavigationTarget(settingId, root)

const sectionScope = inject(SettingsSectionScopeKey, null)

if (sectionScope) {
  watch([() => sectionId, root], ([id, element], _, onCleanup) => {
    if (id && element) {
      onCleanup(sectionScope.register(id, element))
    }
  })
}

defineExpose({
  getElement: () => root.value
})
</script>

<style>
@reference '@renderer-shared/assets/css/tailwind.css';

@layer components {
  .settings-section {
    --settings-row-x-padding: 12px;

    @apply box-border w-full max-w-full;
  }

  .settings-section-header {
    padding-left: var(--settings-row-x-padding);
    padding-right: var(--settings-row-x-padding);

    @apply mb-2;
  }

  .settings-section-title {
    @apply text-la-fg/80 dark:text-la-fg/90 text-sm leading-5 font-bold;
  }

  .settings-section-header--with-suffix {
    @apply flex flex-wrap items-center justify-between gap-x-3 gap-y-2;
  }

  .settings-section-header-suffix {
    @apply ml-auto flex max-w-full items-center;
  }

  .settings-section-body {
    position: relative;
    isolation: isolate;

    @apply w-full max-w-full overflow-hidden rounded-lg;
  }

  .settings-section--highlighted .settings-section-body {
    animation: settings-section-navigation-outline-fade 3400ms linear 1 forwards;
  }

  .settings-section--highlighted .settings-section-body::before {
    position: absolute;
    z-index: -1;
    inset: 0;
    content: '';
    pointer-events: none;
    background-color: var(--la-settings-navigation-highlight-bg);
    animation: settings-section-navigation-highlight-fade 3400ms linear 1 forwards;
  }

  .settings-section:not(.settings-section--no-bg) .settings-section-body {
    @apply bg-la-tint/5 dark:bg-la-tint/8;
  }

  .settings-section-footer {
    padding-left: var(--settings-row-x-padding);
    padding-right: var(--settings-row-x-padding);

    @apply text-la-fg/55 mt-1 text-xs leading-snug;
  }
}

@keyframes settings-section-navigation-highlight-fade {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

@keyframes settings-section-navigation-outline-fade {
  from {
    box-shadow: inset 0 0 0 2px var(--la-settings-navigation-highlight-outline);
  }

  to {
    box-shadow: inset 0 0 0 2px transparent;
  }
}
</style>
