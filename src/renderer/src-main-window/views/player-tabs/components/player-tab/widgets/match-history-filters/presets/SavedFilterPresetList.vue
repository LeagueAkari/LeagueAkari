<template>
  <div v-if="presets.length > 0" class="flex w-full flex-col">
    <div class="text-la-fg/70 mb-2 text-center text-xs font-bold">
      {{ t('playerTabs.matchHistory.filters.savedPresets.emptyStateTitle') }}
    </div>

    <div class="flex flex-wrap items-center justify-center gap-1.5">
      <div
        v-for="preset in presets"
        :key="preset.id"
        class="saved-preset-chip border-la-line/10 bg-la-tint/3 text-la-fg/80 hover:bg-la-tint/8 hover:text-la-fg inline-flex max-w-56 cursor-pointer items-center gap-1.5 rounded border border-solid px-2.5 py-1 text-xs transition-colors"
        role="button"
        tabindex="0"
        @click="handleApplyPreset(preset)"
        @keydown.enter="handleApplyPreset(preset)"
        @keydown.space.prevent="handleApplyPreset(preset)"
      >
        <NIcon class="shrink-0 text-sm text-teal-600 dark:text-teal-300">
          <Bookmark20Regular />
        </NIcon>
        <span class="truncate" :title="preset.name">{{ preset.name }}</span>
        <NTooltip v-if="hasDynamicCurrentTabPlayerPlaceholder(preset.state)">
          <template #trigger>
            <NIcon class="text-la-fg/45 shrink-0 text-xs">
              <Person20Regular />
            </NIcon>
          </template>
          {{ t('playerTabs.matchHistory.filters.savedPresets.dynamicPlayerBadgeTooltip') }}
        </NTooltip>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useInstance } from '@renderer-shared/shards'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { Bookmark20Regular, Person20Regular } from '@vicons/fluent'
import { useTranslation } from 'i18next-vue'
import { NIcon, NTooltip } from 'naive-ui'
import { onMounted } from 'vue'

import { usePlayerTab } from '../../../context'
import { useMatchHistoryFilterEditor } from '../context'
import {
  SavedAdvancedFilterPreset,
  hasDynamicCurrentTabPlayerPlaceholder,
  materializePresetFilterState
} from './saved-filter-presets'
import { useSavedFilterPresets } from './use-saved-filter-presets'

const { t } = useTranslation()
const componentName = useComponentName()
const logger = useInstance(LoggerRenderer)
const { puuid } = usePlayerTab()
const { cachedSummoners, setState } = useMatchHistoryFilterEditor()
const { presets, load } = useSavedFilterPresets()

const handleApplyPreset = (preset: SavedAdvancedFilterPreset) => {
  setState(
    materializePresetFilterState(preset.state, {
      currentPuuid: puuid.value,
      cachedSummoners: cachedSummoners.value
    })
  )
}

onMounted(() => {
  void load().catch((error) => {
    logger.warn(componentName, 'Failed to load saved advanced filter presets', error)
  })
})
</script>

<style scoped>
.saved-preset-chip:focus {
  outline: none;
}

.saved-preset-chip:focus-visible {
  background-color: var(--la-color-control-hover);
  color: var(--la-color-text-primary);
}
</style>
