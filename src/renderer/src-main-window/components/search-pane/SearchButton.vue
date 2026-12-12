<template>
  <NTooltip :disabled="!compact" :z-index="TITLEBAR_TOOLTIP_Z_INDEX">
    <template #trigger>
      <button
        type="button"
        class="search-button"
        :class="{ 'is-compact': compact }"
        :aria-label="t('titlebar.search.open')"
        @click="openSearch()"
      >
        <NIcon class="search-button__icon" aria-hidden="true"><Search20RegularIcon /></NIcon>
        <span class="search-button__label">{{ t('titlebar.search.open') }}</span>
        <kbd class="search-button__shortcut" aria-hidden="true">{{ shortcutLabel }}</kbd>
      </button>
    </template>
    {{ t('titlebar.search.open') }}
  </NTooltip>
</template>

<script setup lang="ts">
import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import { Search20Regular as Search20RegularIcon } from '@vicons/fluent'
import { useEventListener } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import { NIcon, NTooltip } from 'naive-ui'
import { computed } from 'vue'

import { useMainWindowAppContext } from '@main-window/context'

const TITLEBAR_TOOLTIP_Z_INDEX = 75000

defineProps<{ compact: boolean }>()

const { t } = useTranslation()
const { openSearch } = useMainWindowAppContext()
const appCommon = useAppCommonStore()
const shortcutLabel = computed(() => (appCommon.isMacOS ? '⌘ K' : 'Ctrl K'))

useEventListener(window, 'keydown', (event) => {
  const usesPlatformModifier = appCommon.isMacOS
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey

  if (
    event.repeat ||
    event.altKey ||
    event.shiftKey ||
    !usesPlatformModifier ||
    event.key.toLowerCase() !== 'k'
  ) {
    return
  }

  event.preventDefault()
  openSearch()
})
</script>

<style scoped>
.search-button {
  display: flex;
  height: 24px;
  margin-right: 4px;
  padding: 0 7px 0 8px;
  appearance: none;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  --la-search-button-current-border: var(--la-search-button-border);
  color: var(--la-search-button-text);
  border: 1px solid var(--la-search-button-current-border);
  border-radius: 6px;
  outline: 0;
  background-color: var(--la-search-button-bg);
  box-shadow: var(--la-search-button-shadow);
  font: inherit;
  line-height: 1;
  cursor: pointer;
  transition:
    border-color 0.2s,
    background-color 0.2s,
    color 0.2s,
    box-shadow 0.2s;
  -webkit-app-region: no-drag;

  &:hover {
    --la-search-button-current-border: var(--la-search-button-border-hover);
    color: var(--la-search-button-text-hover);
    background-color: var(--la-search-button-bg-hover);
  }

  &:active {
    background-color: var(--la-search-button-bg-pressed);
  }

  &:focus-visible {
    border-color: var(--la-search-button-border-focus, var(--la-search-button-current-border));
    box-shadow: 0 0 0 2px color-mix(in oklch, var(--la-color-link) 20%, transparent);
  }
}

.search-button__icon {
  flex-shrink: 0;
  font-size: 14px;
}

.search-button__label {
  font-size: 12px;
  white-space: nowrap;
}

.search-button__shortcut {
  display: inline-flex;
  height: 17px;
  padding: 0 5px;
  flex-shrink: 0;
  align-items: center;
  box-sizing: border-box;
  color: var(--la-search-button-shortcut-text);
  border: 1px solid var(--la-search-button-shortcut-border);
  border-radius: 4px;
  background-color: var(--la-search-button-shortcut-bg);
  box-shadow: var(--la-search-button-shortcut-shadow);
  font-family: inherit;
  font-size: 9px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}

.search-button.is-compact {
  width: 30px;
  padding: 0;
  justify-content: center;

  .search-button__icon {
    font-size: 15px;
  }

  .search-button__label,
  .search-button__shortcut {
    display: none;
  }
}
</style>
