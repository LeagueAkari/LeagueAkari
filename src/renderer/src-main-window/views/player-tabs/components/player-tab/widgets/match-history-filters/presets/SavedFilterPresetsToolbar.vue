<template>
  <div class="flex items-center gap-2">
    <NPopover
      v-model:show="showPresetsPopover"
      trigger="click"
      placement="bottom-end"
      raw
      @update:show="handlePopoverShowChange"
    >
      <template #trigger>
        <NButton size="small" tertiary :disabled="disabled">
          <template #icon>
            <NIcon size="14"><Bookmark20Regular /></NIcon>
          </template>
          <span class="inline-flex items-center gap-1.5">
            <span>{{ t('playerTabs.matchHistory.filters.savedPresets.button') }}</span>
            <span
              v-if="presets.length > 0"
              class="bg-la-tint/10 text-la-fg/70 rounded px-1 text-xs leading-4 font-medium [font-variant-numeric:tabular-nums]"
            >
              {{ presets.length }}
            </span>
          </span>
        </NButton>
      </template>

      <div
        class="bg-la-surface border-la-line/10 w-84 rounded-lg border border-solid p-2.5 shadow-sm"
      >
        <div class="mb-2 flex items-center justify-between gap-2 px-1">
          <span class="text-la-fg/80 text-xs font-bold">
            {{ t('playerTabs.matchHistory.filters.savedPresets.listTitle') }}
          </span>
          <span class="text-la-fg/45 text-xs [font-variant-numeric:tabular-nums]">
            {{ presets.length }} / {{ SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT }}
          </span>
        </div>

        <div
          v-if="presets.length === 0"
          class="text-la-fg/50 px-2 py-5 text-center text-xs leading-5"
        >
          {{ t('playerTabs.matchHistory.filters.savedPresets.empty') }}
        </div>

        <NScrollbar v-else class="max-h-64">
          <div class="flex flex-col gap-0.5">
            <div
              v-for="preset in presets"
              :key="preset.id"
              class="hover:bg-la-tint/4 flex items-center gap-1 rounded px-1.5 py-1 transition-colors"
            >
              <div
                class="preset-apply-trigger flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded px-1 py-0.5"
                role="button"
                tabindex="0"
                @click="handleApplyPreset(preset)"
                @keydown.enter="handleApplyPreset(preset)"
                @keydown.space.prevent="handleApplyPreset(preset)"
              >
                <NIcon class="shrink-0 text-sm text-teal-600 dark:text-teal-300">
                  <Bookmark20Regular />
                </NIcon>
                <span class="text-la-fg/85 truncate text-xs" :title="preset.name">
                  {{ preset.name }}
                </span>
                <NTooltip v-if="hasDynamicCurrentTabPlayerPlaceholder(preset.state)">
                  <template #trigger>
                    <NIcon class="text-la-fg/45 shrink-0 text-xs">
                      <Person20Regular />
                    </NIcon>
                  </template>
                  {{ t('playerTabs.matchHistory.filters.savedPresets.dynamicPlayerBadgeTooltip') }}
                </NTooltip>
              </div>

              <div
                v-if="pendingConfirm?.presetId === preset.id"
                class="flex shrink-0 items-center gap-1"
              >
                <NButton size="tiny" tertiary :disabled="isMutating" @click="clearPendingConfirm">
                  {{ t('playerTabs.matchHistory.filters.savedPresets.cancel') }}
                </NButton>
                <NButton
                  size="tiny"
                  :type="pendingConfirm.action === 'delete' ? 'error' : 'warning'"
                  :loading="isMutating"
                  :disabled="isMutating"
                  @click="handleConfirmPendingAction(preset)"
                >
                  {{
                    pendingConfirm.action === 'delete'
                      ? t('playerTabs.matchHistory.filters.savedPresets.confirmDelete')
                      : t('playerTabs.matchHistory.filters.savedPresets.confirmOverwrite')
                  }}
                </NButton>
              </div>

              <div v-else class="flex shrink-0 items-center gap-0.5">
                <NTooltip v-if="canSave && !disabled">
                  <template #trigger>
                    <NButton
                      size="tiny"
                      quaternary
                      :disabled="isMutating"
                      :aria-label="t('playerTabs.matchHistory.filters.savedPresets.overwrite')"
                      @click="requestPendingConfirm(preset.id, 'overwrite')"
                    >
                      <template #icon>
                        <NIcon size="13"><ArrowSync20Regular /></NIcon>
                      </template>
                    </NButton>
                  </template>
                  {{ t('playerTabs.matchHistory.filters.savedPresets.overwrite') }}
                </NTooltip>

                <NTooltip>
                  <template #trigger>
                    <NButton
                      size="tiny"
                      quaternary
                      :disabled="isMutating"
                      :aria-label="t('playerTabs.matchHistory.filters.savedPresets.rename')"
                      @click="handleOpenRenameModal(preset)"
                    >
                      <template #icon>
                        <NIcon size="13"><Edit20Regular /></NIcon>
                      </template>
                    </NButton>
                  </template>
                  {{ t('playerTabs.matchHistory.filters.savedPresets.rename') }}
                </NTooltip>

                <NTooltip>
                  <template #trigger>
                    <NButton
                      size="tiny"
                      quaternary
                      type="error"
                      :disabled="isMutating"
                      :aria-label="t('playerTabs.matchHistory.filters.savedPresets.delete')"
                      @click="requestPendingConfirm(preset.id, 'delete')"
                    >
                      <template #icon>
                        <NIcon size="13"><Delete20Regular /></NIcon>
                      </template>
                    </NButton>
                  </template>
                  {{ t('playerTabs.matchHistory.filters.savedPresets.delete') }}
                </NTooltip>
              </div>
            </div>
          </div>
        </NScrollbar>
      </div>
    </NPopover>

    <NTooltip :disabled="!isLimitReached">
      <template #trigger>
        <span>
          <NButton
            size="small"
            tertiary
            type="primary"
            :disabled="!canSave || disabled || isLimitReached"
            @click="handleOpenSaveModal"
          >
            <template #icon>
              <NIcon size="14"><Save20Regular /></NIcon>
            </template>
            {{ t('playerTabs.matchHistory.filters.savedPresets.saveButton') }}
          </NButton>
        </span>
      </template>
      {{
        t('playerTabs.matchHistory.filters.savedPresets.limitReached', {
          max: SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT
        })
      }}
    </NTooltip>

    <NModal v-model:show="showSaveModal">
      <div
        class="bg-la-surface border-la-line/10 w-96 max-w-[90vw] rounded-lg border border-solid p-3.5"
      >
        <div class="text-la-fg mb-3 text-base font-bold">
          {{ t('playerTabs.matchHistory.filters.savedPresets.saveModalTitle') }}
        </div>

        <div class="mb-3 flex flex-col gap-3">
          <NInput
            v-model:value="saveName"
            size="small"
            clearable
            autofocus
            :maxlength="SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH"
            show-count
            :placeholder="t('playerTabs.matchHistory.filters.savedPresets.namePlaceholder')"
            @keydown.enter="handleSaveNameEnter"
          />

          <div v-if="currentFilterReferencesTabPlayer" class="flex flex-col gap-1">
            <NCheckbox v-model:checked="bindCurrentTabPlayer" size="small">
              {{ t('playerTabs.matchHistory.filters.savedPresets.bindCurrentPlayerLabel') }}
            </NCheckbox>
            <div class="text-la-fg/50 pl-6 text-xs leading-4">
              {{ t('playerTabs.matchHistory.filters.savedPresets.bindCurrentPlayerDescription') }}
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <NButton size="small" tertiary @click="showSaveModal = false">
            {{ t('playerTabs.matchHistory.filters.savedPresets.cancel') }}
          </NButton>
          <NButton
            size="small"
            type="primary"
            :disabled="!normalizedSaveName || isMutating"
            :loading="isMutating"
            @click="handleConfirmSave"
          >
            {{ t('playerTabs.matchHistory.filters.savedPresets.confirmSave') }}
          </NButton>
        </div>
      </div>
    </NModal>

    <NModal v-model:show="showRenameModal">
      <div
        class="bg-la-surface border-la-line/10 w-96 max-w-[90vw] rounded-lg border border-solid p-3.5"
      >
        <div class="text-la-fg mb-3 text-base font-bold">
          {{ t('playerTabs.matchHistory.filters.savedPresets.renameModalTitle') }}
        </div>

        <div class="mb-3">
          <NInput
            v-model:value="renameName"
            size="small"
            clearable
            autofocus
            :maxlength="SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH"
            show-count
            :placeholder="t('playerTabs.matchHistory.filters.savedPresets.namePlaceholder')"
            @keydown.enter="handleRenameNameEnter"
          />
        </div>

        <div class="flex justify-end gap-2">
          <NButton size="small" tertiary @click="showRenameModal = false">
            {{ t('playerTabs.matchHistory.filters.savedPresets.cancel') }}
          </NButton>
          <NButton
            size="small"
            type="primary"
            :disabled="!normalizedRenameName || isMutating"
            :loading="isMutating"
            @click="handleConfirmRename"
          >
            {{ t('playerTabs.matchHistory.filters.savedPresets.confirmRename') }}
          </NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>

<script setup lang="ts">
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useInstance } from '@renderer-shared/shards'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import {
  ArrowSync20Regular,
  Bookmark20Regular,
  Delete20Regular,
  Edit20Regular,
  Person20Regular,
  Save20Regular
} from '@vicons/fluent'
import { useTranslation } from 'i18next-vue'
import {
  NButton,
  NCheckbox,
  NIcon,
  NInput,
  NModal,
  NPopover,
  NScrollbar,
  NTooltip,
  useMessage
} from 'naive-ui'
import { computed, onMounted, ref } from 'vue'

import { usePlayerTab } from '../../../context'
import { MatchHistoryFilterState } from '../filter-state'
import {
  SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT,
  SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH,
  SavedAdvancedFilterPreset,
  hasCurrentTabPlayerReference,
  hasDynamicCurrentTabPlayerPlaceholder,
  materializePresetFilterState,
  normalizePresetName
} from './saved-filter-presets'
import { useSavedFilterPresets } from './use-saved-filter-presets'

type PendingConfirmAction = {
  presetId: string
  action: 'overwrite' | 'delete'
}

const { filterState, canSave, disabled } = defineProps<{
  filterState: MatchHistoryFilterState
  canSave: boolean
  disabled: boolean
}>()

const emit = defineEmits<{
  apply: [state: MatchHistoryFilterState]
}>()

const { t } = useTranslation()
const message = useMessage()
const componentName = useComponentName()
const logger = useInstance(LoggerRenderer)
const { puuid } = usePlayerTab()
const { presets, load, createPreset, overwritePreset, renamePreset, deletePreset } =
  useSavedFilterPresets()

const showPresetsPopover = ref(false)
const showSaveModal = ref(false)
const showRenameModal = ref(false)
const isMutating = ref(false)
const pendingConfirm = ref<PendingConfirmAction | null>(null)

const saveName = ref('')
const bindCurrentTabPlayer = ref(true)

const renamingPresetId = ref<string | null>(null)
const renameName = ref('')

const isLimitReached = computed(
  () => presets.value.length >= SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT
)
const normalizedSaveName = computed(() => normalizePresetName(saveName.value))
const normalizedRenameName = computed(() => normalizePresetName(renameName.value))
const currentFilterReferencesTabPlayer = computed(() =>
  hasCurrentTabPlayerReference(filterState, puuid.value)
)

const clearPendingConfirm = () => {
  pendingConfirm.value = null
}

const requestPendingConfirm = (presetId: string, action: PendingConfirmAction['action']) => {
  pendingConfirm.value = { presetId, action }
}

const handlePopoverShowChange = (show: boolean) => {
  clearPendingConfirm()

  if (show) {
    void load().catch((error) => {
      logger.warn(componentName, 'Failed to load saved advanced filter presets', error)
    })
  }
}

const handleApplyPreset = (preset: SavedAdvancedFilterPreset) => {
  const nextState = materializePresetFilterState(preset.state, {
    currentPuuid: puuid.value,
    cachedSummoners: filterState.cachedSummoners
  })

  clearPendingConfirm()
  emit('apply', nextState)
  showPresetsPopover.value = false
}

const handleOpenSaveModal = () => {
  if (!canSave || disabled || isLimitReached.value) {
    return
  }

  saveName.value = ''
  bindCurrentTabPlayer.value = true
  showSaveModal.value = true
}

const handleSaveNameEnter = (event: KeyboardEvent) => {
  if (event.isComposing) {
    return
  }

  void handleConfirmSave()
}

const handleConfirmSave = async () => {
  if (!normalizedSaveName.value || isMutating.value || !canSave || disabled) {
    return
  }

  isMutating.value = true

  try {
    await createPreset({
      name: normalizedSaveName.value,
      state: filterState,
      currentPuuid: puuid.value,
      bindCurrentTabPlayer: currentFilterReferencesTabPlayer.value && bindCurrentTabPlayer.value
    })
    showSaveModal.value = false
    message.success(t('playerTabs.matchHistory.filters.savedPresets.saveSuccess'))
  } catch (error) {
    logger.warn(componentName, 'Failed to save advanced filter preset', error)
    message.error(t('playerTabs.matchHistory.filters.savedPresets.saveFailed'))
  } finally {
    isMutating.value = false
  }
}

const handleOverwritePreset = async (preset: SavedAdvancedFilterPreset) => {
  if (!canSave || disabled || isMutating.value) {
    return
  }

  isMutating.value = true

  try {
    await overwritePreset(preset.id, {
      state: filterState,
      currentPuuid: puuid.value,
      bindCurrentTabPlayer: currentFilterReferencesTabPlayer.value
    })
    clearPendingConfirm()
    message.success(
      t('playerTabs.matchHistory.filters.savedPresets.overwriteSuccess', { name: preset.name })
    )
  } catch (error) {
    logger.warn(componentName, 'Failed to overwrite advanced filter preset', error)
    message.error(t('playerTabs.matchHistory.filters.savedPresets.saveFailed'))
  } finally {
    isMutating.value = false
  }
}

const handleOpenRenameModal = (preset: SavedAdvancedFilterPreset) => {
  clearPendingConfirm()
  renamingPresetId.value = preset.id
  renameName.value = preset.name
  showPresetsPopover.value = false
  showRenameModal.value = true
}

const handleRenameNameEnter = (event: KeyboardEvent) => {
  if (event.isComposing) {
    return
  }

  void handleConfirmRename()
}

const handleConfirmRename = async () => {
  if (!renamingPresetId.value || !normalizedRenameName.value || isMutating.value) {
    return
  }

  isMutating.value = true

  try {
    await renamePreset(renamingPresetId.value, normalizedRenameName.value)
    showRenameModal.value = false
    renamingPresetId.value = null
    message.success(t('playerTabs.matchHistory.filters.savedPresets.renameSuccess'))
  } catch (error) {
    logger.warn(componentName, 'Failed to rename advanced filter preset', error)
    message.error(t('playerTabs.matchHistory.filters.savedPresets.saveFailed'))
  } finally {
    isMutating.value = false
  }
}

const handleDeletePreset = async (preset: SavedAdvancedFilterPreset) => {
  if (isMutating.value) {
    return
  }

  isMutating.value = true

  try {
    await deletePreset(preset.id)
    clearPendingConfirm()
    message.success(
      t('playerTabs.matchHistory.filters.savedPresets.deleteSuccess', { name: preset.name })
    )
  } catch (error) {
    logger.warn(componentName, 'Failed to delete advanced filter preset', error)
    message.error(t('playerTabs.matchHistory.filters.savedPresets.deleteFailed'))
  } finally {
    isMutating.value = false
  }
}

const handleConfirmPendingAction = (preset: SavedAdvancedFilterPreset) => {
  if (!pendingConfirm.value || pendingConfirm.value.presetId !== preset.id) {
    return
  }

  if (pendingConfirm.value.action === 'delete') {
    void handleDeletePreset(preset)
    return
  }

  void handleOverwritePreset(preset)
}

onMounted(() => {
  void load().catch((error) => {
    logger.warn(componentName, 'Failed to load saved advanced filter presets', error)
  })
})
</script>

<style scoped>
.preset-apply-trigger:focus {
  outline: none;
}

.preset-apply-trigger:focus-visible {
  background-color: var(--la-color-control-hover);
  color: var(--la-color-text-primary);
}
</style>
