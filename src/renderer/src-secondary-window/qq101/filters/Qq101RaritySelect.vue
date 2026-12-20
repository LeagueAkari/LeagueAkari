<template>
  <NSelect
    v-bind="filterSelectDefaults"
    :value="value"
    :options="options"
    :aria-label="t('qq101.rarity')"
    @update:value="(value, option) => emit('update:value', value, option)"
  />
</template>

<script setup lang="ts">
import {
  filterSelectDefaults,
  type FilterSelectEvents
} from '@secondary-window/components/query-filter/select-presentation'
import { NSelect } from 'naive-ui'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

import type { MayhemRarity } from '@shared/data-adapter/qq101/mayhem'

defineProps<{ value: MayhemRarity }>()
const emit = defineEmits<FilterSelectEvents<MayhemRarity>>()

const { t } = useTranslation()

const options = computed(() => {
  const values = ['all', 'kSilver', 'kGold', 'kPrismatic'] as const

  return values.map((value) => ({
    value,
    label: t(value === 'all' ? 'qq101.all' : `qq101.rarities.${value}`)
  }))
})
</script>
