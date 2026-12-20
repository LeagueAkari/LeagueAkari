<template>
  <NSelect
    v-bind="filterSelectDefaults"
    :value="value"
    :options="options"
    :disabled="disabled"
    :aria-label="t('qq101.details.rounds')"
    @update:value="(value, option) => emit('update:value', value, option)"
  />
</template>
<script setup lang="ts">
import {
  filterSelectDefaults,
  type FilterSelectEvents
} from '@secondary-window/components/query-filter/select-presentation'
import { useTranslation } from 'i18next-vue'
import { NSelect } from 'naive-ui'
import { computed } from 'vue'

defineProps<{ value: number | 'all'; disabled: boolean }>()
const emit = defineEmits<FilterSelectEvents<number | 'all'>>()
const { t } = useTranslation()

const options = computed(() => [
  { label: t('qq101.details.rounds'), value: 'all' },
  ...[1, 2, 3, 4].map((stage) => ({ label: t('qq101.details.stage', { stage }), value: stage }))
])
</script>
