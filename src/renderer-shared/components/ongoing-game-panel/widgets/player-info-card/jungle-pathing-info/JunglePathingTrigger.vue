<template>
  <div
    class="flex w-full cursor-pointer items-center gap-2 rounded border border-indigo-500/60 bg-indigo-500/8 px-2 py-1 transition-[filter] hover:brightness-110 dark:border-indigo-300/56 dark:bg-indigo-300/8"
  >
    <div class="shrink-0">
      <GankMap
        v-if="stats"
        :position-points="stats.minutePositions"
        :kill-points="stats.gankPositions"
        :size="48"
        heatmap
        :heatmap-grid-size="7"
        :heatmap-cell-limit="14"
      />
      <div
        v-else
        class="bg-la-tint/10 text-la-fg/35 flex size-12 shrink-0 items-center justify-center rounded text-[10px]"
      >
        {{ t('ongoingGame.junglePathing.noDataShort') }}
      </div>
    </div>

    <div class="flex min-w-0 flex-1 flex-col justify-center gap-1 text-[11px]">
      <div v-if="stats" class="text-la-fg/80 flex min-w-0 items-center gap-1.5">
        <ChampionIcon
          v-if="championId != null"
          :champion-id="championId"
          class="size-4 shrink-0 rounded-full"
        />
        <span class="shrink-0 font-semibold text-indigo-900/75 dark:text-indigo-100/80">{{
          t('ongoingGame.junglePathing.gamesAnalyzed', { count: stats.gamesAnalyzed })
        }}</span>
        <span class="text-la-fg/35 shrink-0">·</span>
        <span class="min-w-0 truncate whitespace-nowrap" :class="topsideTextColor(stats)">{{
          topsideTextTrigger(t, stats)
        }}</span>
      </div>
      <div v-else class="text-la-fg/50">
        {{ placeholderText }}
      </div>

      <div v-if="stats" class="text-la-fg/75 flex min-w-0">
        <span class="inline-flex min-w-0 gap-1.5 whitespace-nowrap">
          <span class="inline-flex items-baseline gap-1">
            <span class="text-red-600 dark:text-red-400">{{
              t('ongoingGame.junglePathing.zoneTiny.top')
            }}</span>
            <span>{{ formatWeightSum(stats.topZoneWeightSum) }}</span>
          </span>
          <span class="text-la-fg/25">|</span>
          <span class="inline-flex items-baseline gap-1">
            <span class="text-amber-600 dark:text-yellow-400">{{
              t('ongoingGame.junglePathing.zoneTiny.mid')
            }}</span>
            <span>{{ formatWeightSum(stats.midZoneWeightSum) }}</span>
          </span>
          <span class="text-la-fg/25">|</span>
          <span class="inline-flex items-baseline gap-1">
            <span class="text-blue-600 dark:text-blue-400">{{
              t('ongoingGame.junglePathing.zoneTiny.bot')
            }}</span>
            <span>{{ formatWeightSum(stats.botZoneWeightSum) }}</span>
          </span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import GankMap from '@renderer-shared/components/jungle-pathing-analysis/GankMap.vue'
import {
  formatWeightSum,
  topsideTextColor,
  topsideTextTrigger
} from '@renderer-shared/components/jungle-pathing-analysis/preference'
import type { AggregatedJungleAnalysis } from '@shared/data-adapter/analysis/player'
import { useTranslation } from 'i18next-vue'

defineProps<{
  stats: AggregatedJungleAnalysis | null
  championId: number | null
  placeholderText: string
}>()

const { t } = useTranslation()
</script>
