<template>
  <NSelect
    v-bind="filterSelectDefaults"
    :value="value"
    :options="options"
    :fallback-option="positionOption"
    :render-label="renderPositionLabel"
    :aria-label="t('qq101.position')"
    @update:value="(value, option) => emit('update:value', value, option)"
  />
</template>

<script setup lang="ts" generic="T extends string">
import {
  filterSelectDefaults,
  type FilterSelectEvents,
  renderPositionLabel
} from '@secondary-window/components/query-filter/select-presentation'
import { NSelect } from 'naive-ui'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

const { positions } = defineProps<{
  value: T | null
  positions: readonly T[]
}>()
const emit = defineEmits<FilterSelectEvents<T>>()

const { t } = useTranslation()

const positionOption = (value: string) => ({
  value,
  label: t(`qq101.positions.${value === 'SUPPORT' ? 'utility' : value.toLowerCase()}`)
})

const options = computed(() => positions.map(positionOption))
</script>
