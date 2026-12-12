<template>
  <div
    class="bg-la-surface box-border flex size-full flex-col gap-3 rounded-lg border border-solid border-white/10 p-3"
  >
    <div class="mb-2 flex flex-wrap items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <div class="flex min-w-0 items-center gap-2 text-base font-bold">
          <NIcon class="shrink-0 text-base"><Filter20Regular /></NIcon>
          <span class="truncate">{{ t('playerTabs.matchHistory.filters.title') }}</span>
        </div>
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-3">
        <NRadioGroup v-model:value="activeMode" size="small" :disabled="!!collectState">
          <NRadioButton value="simple">
            {{ t('playerTabs.matchHistory.filters.simpleTab') }}
          </NRadioButton>
          <NRadioButton value="advanced">
            {{ t('playerTabs.matchHistory.filters.advancedTab') }}
          </NRadioButton>
        </NRadioGroup>

        <div class="bg-la-tint/10 h-6 w-px"></div>

        <SavedFilterPresetsToolbar
          v-if="activeMode === 'advanced'"
          :filter-state="advancedFilterState"
          :can-save="rootHasCombinator"
          :disabled="!!collectState"
          @apply="handleApplySavedPreset"
        />

        <NButton
          :disabled="!rootHasCombinator || !!collectState"
          tertiary
          size="small"
          type="warning"
          @click="clearFilters"
        >
          <template #icon>
            <NIcon size="14"><RefreshFilled /></NIcon>
          </template>
          {{ t('playerTabs.matchHistory.filters.resetAll') }}
        </NButton>

        <NTooltip>
          <template #trigger>
            <span>
              <NButton
                :disabled="!canOpenCollectModeSettings || !!collectState"
                size="small"
                type="primary"
                @click="handleOpenCollectModeSettingsModal"
              >
                <span class="inline-flex items-center gap-1">
                  <span>{{ t('playerTabs.matchHistory.collectMode.openSettings') }}</span>
                  <NIcon size="13" class="opacity-70"><Info16Regular /></NIcon>
                </span>
              </NButton>
            </span>
          </template>
          <div class="max-w-60 space-y-2">
            <div>
              {{ t('playerTabs.matchHistory.collectMode.tooltipDescription') }}
            </div>
            <div>{{ t('playerTabs.matchHistory.collectMode.tooltipUseCase') }}</div>
          </div>
        </NTooltip>
      </div>
    </div>

    <div class="min-h-0 flex-1">
      <SimpleMatchHistoryFilter v-if="activeMode === 'simple'" v-model="simpleFilterState" />
      <AdvancedMatchHistoryFilter v-else v-model="advancedFilterState" />
    </div>

    <NModal v-model:show="showCollectModeSettingsModal">
      <div class="bg-la-surface rounded-lg border border-solid border-white/10 p-3">
        <div class="text-la-fg mb-3 text-base font-bold">
          {{ t('playerTabs.matchHistory.collectMode.settingsTitle') }}
        </div>

        <div class="mb-3">
          <SettingsSection>
            <SettingsRow
              :label="t('playerTabs.matchHistory.collectMode.countPerIterationLabel')"
              :label-description="
                t('playerTabs.matchHistory.collectMode.countPerIterationDescription')
              "
              :label-width="400"
            >
              <NInputNumber
                :step="5"
                :max="200"
                :min="1"
                style="width: 160px"
                size="small"
                v-model:value="collectModeSettings.countPerIteration"
              />
            </SettingsRow>
            <SettingsRow
              :label="t('playerTabs.matchHistory.collectMode.expectedCountLabel')"
              :label-description="t('playerTabs.matchHistory.collectMode.expectedCountDescription')"
              :label-width="400"
            >
              <NInputNumber
                :step="5"
                :max="1000"
                :min="1"
                style="width: 160px"
                size="small"
                v-model:value="collectModeSettings.expectedCount"
              />
            </SettingsRow>
            <SettingsRow
              :label="t('playerTabs.matchHistory.collectMode.maxIterationLabel')"
              :label-description="t('playerTabs.matchHistory.collectMode.maxIterationDescription')"
              :label-width="400"
            >
              <NInputNumber
                :step="1"
                :max="100"
                :min="1"
                style="width: 160px"
                size="small"
                v-model:value="collectModeSettings.maxIteration"
              />
            </SettingsRow>
          </SettingsSection>
        </div>

        <div class="flex justify-end gap-2">
          <NButton size="small" tertiary @click="handleCloseCollectModeSettingsModal">
            {{ t('playerTabs.matchHistory.collectMode.cancel') }}
          </NButton>
          <NButton
            type="primary"
            size="small"
            :disabled="isLoading || !!collectState"
            @click="handleCollect"
          >
            {{ t('playerTabs.matchHistory.collectMode.startCollect') }}
          </NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>

<script setup lang="ts">
import SettingsRow from '@renderer-shared/components/settings-navigation/SettingsRow.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { Filter20Regular, Info16Regular } from '@vicons/fluent'
import { RefreshFilled } from '@vicons/material'
import { useTranslation } from 'i18next-vue'
import { NButton, NIcon, NInputNumber, NModal, NRadioButton, NRadioGroup, NTooltip } from 'naive-ui'
import { computed, ref, watch } from 'vue'

import { useMatchHistory } from '../../data/match-history'
import { usePlayerTab } from '../../context'
import AdvancedMatchHistoryFilter from './AdvancedMatchHistoryFilter.vue'
import SavedFilterPresetsToolbar from './presets/SavedFilterPresetsToolbar.vue'
import SimpleMatchHistoryFilter from './SimpleMatchHistoryFilter.vue'
import {
  MatchHistoryFilterMode,
  MatchHistoryFilterState,
  SimpleMatchHistoryFilterState,
  clearPredicate as clearStatePredicate,
  clearSimplePredicate,
  createEmptySimpleState,
  createEmptyState,
  hasPredicate,
  hasSimplePredicate,
  toFilterState
} from './filter-state'

const emits = defineEmits<{
  collectBegin: []
}>()

const { t } = useTranslation()

const activeMode = defineModel<MatchHistoryFilterMode>('activeMode', {
  default: 'simple'
})
const simpleFilterState = defineModel<SimpleMatchHistoryFilterState>('simpleFilterState', {
  default: () => createEmptySimpleState()
})
const advancedFilterState = defineModel<MatchHistoryFilterState>('advancedFilterState', {
  default: () => createEmptyState()
})

const { preferredSource, isCrossRegion, sgpApiStatus, puuid, sgpServerId } = usePlayerTab()
const isSgpMatchHistorySource = computed(
  () => (preferredSource.value === 'sgp' || isCrossRegion.value) && sgpApiStatus.value.canUse
)

const activeFilterState = computed(() =>
  activeMode.value === 'simple'
    ? toFilterState(simpleFilterState.value, puuid.value, {
        enablePosition: isSgpMatchHistorySource.value
      })
    : advancedFilterState.value
)

const rootHasCombinator = computed(() =>
  activeMode.value === 'simple'
    ? hasSimplePredicate(simpleFilterState.value, {
        enablePosition: isSgpMatchHistorySource.value
      })
    : hasPredicate(advancedFilterState.value)
)

const { page, collectMatchHistory, collectState, isLoading } = useMatchHistory()

const defaultCollectModeSettings = {
  countPerIteration: 20,
  expectedCount: 20,
  maxIteration: 20
}
const collectModeSettings = ref({ ...defaultCollectModeSettings })
const canOpenCollectModeSettings = computed(
  () => rootHasCombinator.value || page.value?.isLoadedByCollectMode === true
)

watch(
  () => page.value?.collectModeSettings,
  (settings) => {
    collectModeSettings.value = settings ? { ...settings } : { ...defaultCollectModeSettings }
  },
  { immediate: true }
)

const showCollectModeSettingsModal = ref(false)

const handleApplySavedPreset = (nextState: MatchHistoryFilterState) => {
  advancedFilterState.value = nextState
}

const clearFilters = () => {
  if (activeMode.value === 'simple') {
    simpleFilterState.value = clearSimplePredicate(simpleFilterState.value)
  } else {
    advancedFilterState.value = clearStatePredicate(advancedFilterState.value)
  }
}

const handleCollect = () => {
  if (isLoading.value || collectState.value) {
    return
  }

  collectMatchHistory({
    filterState: activeFilterState.value,
    countPerIteration: collectModeSettings.value.countPerIteration,
    expectedCount: collectModeSettings.value.expectedCount,
    maxIteration: collectModeSettings.value.maxIteration,
    queryParams: {
      __sgpServerId: sgpServerId.value,
      tag: page.value?.queryParams.tag,
      tagsQueryType: page.value?.queryParams.tagsQueryType
    }
  })

  showCollectModeSettingsModal.value = false
  emits('collectBegin')
}

const handleOpenCollectModeSettingsModal = () => {
  showCollectModeSettingsModal.value = true
}

const handleCloseCollectModeSettingsModal = () => {
  showCollectModeSettingsModal.value = false
}
</script>
