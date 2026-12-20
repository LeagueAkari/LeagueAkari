<template>
  <NSelect
    v-bind="filterSelectDefaults"
    :value="value"
    :options="options"
    :aria-label="t('qq101.itemType')"
    @update:value="(value, option) => emit('update:value', value, option)"
  />
</template>

<script setup lang="ts">
import {
  filterSelectDefaults,
  type FilterSelectEvents
} from '@secondary-window/components/query-filter/select-presentation'
import type { MayhemItemType } from '@shared/data-adapter/qq101/mayhem'
import { useTranslation } from 'i18next-vue'
import { NSelect } from 'naive-ui'
import { computed } from 'vue'

defineProps<{ value: MayhemItemType }>()
const emit = defineEmits<FilterSelectEvents<MayhemItemType>>()

const { t } = useTranslation()

const options = computed(() =>
  (['all', 'boots', 'finished'] as const).map((value) => ({
    value,
    label: t(value === 'all' ? 'qq101.all' : `qq101.details.${value}`)
  }))
)
</script>
