<template>
  <div class="h-full w-full">
    <NScrollbar class="relative h-full max-w-full">
      <div class="mx-auto flex max-w-200 flex-col gap-6 px-6 pt-4 pb-6">
        <ChampionPurchase
          v-model:ids="list.championIds"
          v-model:budget="list.budget"
          v-model:skip-free="list.skipFree"
          v-model:strategy="list.strategy"
          :editor="editor"
          :presets-ready="ready"
          :connected="!!account"
          :catalog="catalog"
          :job="job"
          :error="error"
          :review="review"
          :progress="progress"
          :stopping="stopping"
          :positions-for="positionsFor"
          @refresh="refresh()"
          @review="openReview"
          @cancel="review = undefined"
          @confirm="confirm"
          @stop="stop"
        />
      </div>
    </NScrollbar>
  </div>
</template>

<script setup lang="ts">
import { ORDERED_CHAMPION_POSITIONS } from '@renderer-shared/components/ordered-champion-selector'
import { NScrollbar } from 'naive-ui'
import { reactive } from 'vue'

import { useSelfHostedLcuDataStore } from '@main-window/shards/self-hosted-lcu-data/store'

import ChampionPurchase from './ChampionPurchase.vue'
import { createShoppingList } from './plan'
import { useChampionPurchases } from './useChampionPurchases'
import { usePurchasePreferences } from './usePurchasePreferences'

const selfHostedLcuData = useSelfHostedLcuDataStore()

const list = reactive(createShoppingList())
const { editor, ready } = usePurchasePreferences(list)

const {
  account,
  catalog,
  error,

  job,
  review,
  progress,
  stopping,

  refresh,
  openReview,
  confirm,
  stop
} = useChampionPurchases(list)

const positionsFor = (id: number) => {
  const positions = selfHostedLcuData.recommendedChampionPositions?.[id]?.recommendedPositions

  return ORDERED_CHAMPION_POSITIONS.filter((role) => positions?.includes(role))
}
</script>
