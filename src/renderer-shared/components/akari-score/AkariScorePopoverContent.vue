<template>
  <div class="text-la-fg/80 dark:text-la-fg/75 w-64 text-xs">
    <div class="flex items-center justify-between gap-4">
      <span class="text-la-fg/95 dark:text-la-fg font-semibold">
        {{ t('akariScore.title') }}
      </span>
      <span class="text-la-fg/95 dark:text-la-fg font-semibold tabular-nums">
        {{ formatValue(score.total, totalPrecision) }}
        <span class="text-la-fg/40 px-1">/</span>
        <span>{{ formatMax(score.maxScore) }}</span>
      </span>
    </div>

    <div class="mt-2 flex flex-col gap-2">
      <div v-for="item in items" :key="item.key" class="flex flex-col gap-1">
        <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3">
          <span class="text-la-fg/70 dark:text-la-fg/60 truncate">
            {{ t(item.labelKey) }}
          </span>
          <span class="text-la-fg/95 dark:text-la-fg text-right tabular-nums">
            {{ formatValue(item.value) }}
            <span class="text-la-fg/40 px-1">/</span>
            <span>{{ formatMax(item.max) }}</span>
          </span>
        </div>
        <NProgress
          :height="5"
          :percentage="item.progressPercentage"
          :show-indicator="false"
          :status="item.progressStatus"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AkariScore } from '@shared/data-adapter/analysis/player'
import { useTranslation } from 'i18next-vue'
import { NProgress } from 'naive-ui'
import { computed } from 'vue'

import { getAkariScoreBreakdownItems } from './score-breakdown'

const props = withDefaults(
  defineProps<{
    score: AkariScore
    totalPrecision?: number
  }>(),
  {
    totalPrecision: 2
  }
)

const { t } = useTranslation()

const items = computed(() => getAkariScoreBreakdownItems(props.score))

const formatValue = (value: number, precision = 2) => {
  if (!Number.isFinite(value)) {
    return t('akariScore.na')
  }

  return value.toFixed(precision)
}

const formatMax = (value: number | null) => {
  if (value === null) {
    return t('akariScore.noFixedCap')
  }

  return Number.isInteger(value) ? value.toString() : value.toFixed(2)
}
</script>
