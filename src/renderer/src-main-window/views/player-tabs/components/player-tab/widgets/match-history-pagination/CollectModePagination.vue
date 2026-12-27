<template>
  <SettingsSection
    v-if="sidebar"
    :title="t('playerTabs.matchHistory.collectMode.collectedPageTitle')"
  >
    <template #headerSuffix>
      <FilterButton
        size="tiny"
        :active="filterActive"
        :disabled="filterDisabled"
        @click="$emit('openFilter')"
      />
    </template>

    <div class="text-la-fg/80 flex flex-col items-end gap-2 p-3 text-[13px]">
      <div class="w-full">
        <CollectModeDescription
          :scanned-count="scannedCount"
          :collected-games-count="collectedGamesCount"
        />
      </div>
      <NButton size="tiny" secondary type="primary" :disabled="exitDisabled" @click="$emit('exit')">
        {{ t('playerTabs.matchHistory.collectMode.reloadNormalPage') }}
      </NButton>
    </div>
  </SettingsSection>

  <div
    v-else
    class="match-history-pagination border-akari-500/30 bg-akari-500/10 dark:border-akari-400/25 dark:bg-akari-400/10 flex flex-col gap-3 rounded border border-solid px-4 py-3 transition-colors @[480px]:flex-row @[480px]:items-center @[480px]:px-2 @[480px]:py-1"
    :class="{
      'shadow-xl shadow-neutral-400 dark:shadow-neutral-800/60': isFloating
    }"
  >
    <div
      class="text-la-fg/80 dark:text-la-fg/60 min-w-0 flex-1 text-sm leading-relaxed @[480px]:truncate @[480px]:leading-5"
    >
      <div
        class="text-la-fg/95 dark:text-la-fg mb-3 text-base font-bold @[480px]:mb-0 @[480px]:inline @[480px]:text-sm"
      >
        {{ t('playerTabs.matchHistory.collectMode.collectedPageTitle') }}
      </div>
      <div class="@[480px]:ml-2 @[480px]:inline">
        <CollectModeDescription
          :scanned-count="scannedCount"
          :collected-games-count="collectedGamesCount"
        />
      </div>
    </div>

    <div class="flex shrink-0 items-center justify-end gap-2">
      <FilterButton
        size="tiny"
        :active="filterActive"
        :disabled="filterDisabled"
        @click="$emit('openFilter')"
      />

      <NButton size="tiny" secondary type="primary" :disabled="exitDisabled" @click="$emit('exit')">
        {{ t('playerTabs.matchHistory.collectMode.reloadNormalPage') }}
      </NButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { useTranslation } from 'i18next-vue'
import { NButton } from 'naive-ui'

import CollectModeDescription from './CollectModeDescription.vue'
import FilterButton from './FilterButton.vue'

defineProps<{
  sidebar: boolean
  isFloating: boolean
  scannedCount: number
  collectedGamesCount: number
  filterActive: boolean
  filterDisabled: boolean
  exitDisabled: boolean
}>()

defineEmits<{
  openFilter: []
  exit: []
}>()

const { t } = useTranslation()
</script>
