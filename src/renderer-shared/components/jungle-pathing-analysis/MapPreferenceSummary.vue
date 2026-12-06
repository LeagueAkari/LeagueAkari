<template>
  <div>
    <div class="text-la-fg/90 mb-1 font-bold">
      {{ t('ongoingGame.junglePathing.mapPref') }}
    </div>
    <div class="flex flex-col gap-1 text-[11px]">
      <div class="text-la-fg/80 flex items-center gap-1.5">
        <span class="text-la-fg/85 dark:text-la-fg/90">{{
          t('ongoingGame.junglePathing.gamesAnalyzed', { count: stats.gamesAnalyzed })
        }}</span>
        <span class="text-la-fg/35">·</span>
        <span class="whitespace-nowrap" :class="topsideTextColor(stats)">{{
          topsideTextWithPct(t, stats)
        }}</span>
      </div>

      <div class="text-la-fg/75 flex items-baseline gap-2">
        <span class="text-la-fg/45 shrink-0">{{ t('ongoingGame.junglePathing.zoneWeight') }}</span>
        <span class="inline-flex gap-2 whitespace-nowrap">
          <span class="inline-flex items-baseline gap-1">
            <span class="text-red-600 dark:text-red-400">{{
              t('ongoingGame.junglePathing.topShort')
            }}</span>
            <span>{{ formatWeightSum(stats.topZoneWeightSum) }}</span>
          </span>
          <span class="text-la-fg/25">|</span>
          <span class="inline-flex items-baseline gap-1">
            <span class="text-amber-600 dark:text-yellow-400">{{
              t('ongoingGame.junglePathing.midShort')
            }}</span>
            <span>{{ formatWeightSum(stats.midZoneWeightSum) }}</span>
          </span>
          <span class="text-la-fg/25">|</span>
          <span class="inline-flex items-baseline gap-1">
            <span class="text-blue-600 dark:text-blue-400">{{
              t('ongoingGame.junglePathing.botShort')
            }}</span>
            <span>{{ formatWeightSum(stats.botZoneWeightSum) }}</span>
          </span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AggregatedJungleAnalysis } from '@shared/data-adapter/analysis/player'
import { useTranslation } from 'i18next-vue'

import { formatWeightSum, topsideTextColor, topsideTextWithPct } from './preference'

defineProps<{
  stats: AggregatedJungleAnalysis
}>()

const { t } = useTranslation()
</script>
