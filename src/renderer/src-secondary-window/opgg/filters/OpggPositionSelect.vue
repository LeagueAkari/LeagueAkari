<template>
  <NSelect
    v-bind="filterSelectDefaults"
    :value="value"
    :options="positionOptions"
    :render-label="renderPositionLabel"
    :aria-label="t('opgg.filters.position')"
    :placeholder="t('opgg.filters.position')"
    @update:value="(value, option) => emit('update:value', value, option)"
  />
</template>

<script setup lang="ts">
import {
  filterSelectDefaults,
  type FilterSelectEvents,
  renderPositionLabel
} from '@secondary-window/components/query-filter/select-presentation'
import { NSelect } from 'naive-ui'
import type { OpggChampionDataPreferences } from '@shared/types/champion-data'
import { usePositionOptions } from '../utils/options'
import { useTranslation } from 'i18next-vue'

const { includeAll } = defineProps<{
  value: OpggChampionDataPreferences['position']
  includeAll: boolean
}>()
const emit = defineEmits<FilterSelectEvents<OpggChampionDataPreferences['position']>>()

const { t } = useTranslation()

const { positionOptions } = usePositionOptions(() => includeAll)
</script>
