<template>
  <div class="border-la-line/10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t p-3">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <TooltipWithIcon class="text-la-fg/60 text-xs">
        <NCheckbox
          v-model:checked="skipFree"
          size="small"
          :theme-overrides="{ labelPadding: '0 0 0 8px' }"
          :disabled="disabled"
        >
          {{ t('skipFree') }}
        </NCheckbox>
        <template #tooltip>
          <div class="max-w-70 text-xs leading-relaxed">{{ t('freeHint') }}</div>
        </template>
      </TooltipWithIcon>
      <NRadioGroup v-model:value="strategy" size="small" :disabled="disabled">
        <div class="flex items-center gap-1">
          <NRadio value="in-order">{{ t('inOrder') }}</NRadio>
          <NRadio value="max-count">{{ t('maxCount') }}</NRadio>
        </div>
      </NRadioGroup>
    </div>
    <!-- 预留进度和停止按钮的空间，购买开始时整组控件不会换行。 -->
    <div class="flex grow basis-96 items-center justify-between gap-3">
      <NInputNumber
        v-model:value="budget"
        size="small"
        clearable
        :show-button="false"
        class="w-48!"
        :precision="0"
        :min="0"
        :max="2147483647"
        :disabled="disabled"
        :placeholder="t('noLimit')"
      >
        <template #prefix>
          <span class="mr-1.5 text-[13px] whitespace-nowrap">{{ t('budget') }}</span>
          <BlueEssence />
        </template>
      </NInputNumber>
      <template v-if="job === 'buying'">
        <div
          class="text-la-fg/70 ml-auto flex shrink-0 items-center gap-2 text-xs tabular-nums"
          role="status"
        >
          <NSpin :size="14" />
          <span v-if="progress">{{ progress.current }} / {{ progress.order.items.length }}</span>
        </div>
        <NButton secondary size="small" type="warning" :disabled="stopping" @click="emit('stop')">
          {{ t(stopping ? 'stopping' : 'stop') }}
        </NButton>
      </template>
      <NPopconfirm
        v-else
        placement="top-end"
        :show="!!review"
        :show-icon="false"
        @update:show="handleReviewChange"
      >
        <template #trigger>
          <NButton type="primary" size="small" :disabled="disabled || !canBuy">
            {{ t('buy') }}
          </NButton>
        </template>
        <div v-if="review" class="flex w-full max-w-80 min-w-72 flex-col gap-2 text-xs">
          <span class="text-[13px] leading-5 font-semibold">
            {{ t('order', { count: review.items.length }) }}
          </span>
          <div class="border-la-line/10 border-b pb-2">
            <NScrollbar style="max-height: min(12rem, 32vh)">
              <div
                v-for="item in review.items"
                :key="item.id"
                class="flex items-center gap-2 py-1 pr-2"
              >
                <ChampionIcon :champion-id="item.id" class="size-5 shrink-0 rounded" />
                <span class="min-w-0 flex-1 wrap-anywhere">{{ championName(item) }}</span>
                <span v-if="catalog?.offers.get(item.id)?.free" class="text-la-fg/60 shrink-0">{{
                  t('free')
                }}</span>
                <BlueEssence :amount="item.price" />
              </div>
            </NScrollbar>
          </div>
          <div
            v-if="review.shortfall"
            class="flex items-center gap-1.5 text-amber-700 dark:text-amber-300/85"
          >
            <NIcon :component="WarningOutline" :size="14" class="shrink-0" />
            {{ t(`shortfall.${review.shortfall}`) }}
          </div>
        </div>
        <template v-if="review" #action>
          <div class="flex w-full max-w-80 flex-wrap items-center justify-end gap-x-3 gap-y-2">
            <span class="text-la-fg/65 mr-auto text-xs whitespace-nowrap">
              <TranslationComponent :translation="t('remaining')">
                <template #before><BlueEssence :amount="review.balance" /></template>
                <template #after><BlueEssence :amount="review.balance - review.total" /></template>
              </TranslationComponent>
            </span>
            <div class="flex items-center">
              <NButton size="tiny" @click="emit('cancel')">{{ t('cancel') }}</NButton>
              <NButton size="tiny" type="primary" @click="emit('confirm')">
                <span class="leading-tight">
                  <TranslationComponent :translation="t('confirm')">
                    <template #cost>
                      <BlueEssence
                        class="mx-1 [&>img]:brightness-100! dark:[&>img]:brightness-50!"
                        :amount="review.total"
                      />
                    </template>
                  </TranslationComponent>
                </span>
              </NButton>
            </div>
          </div>
        </template>
      </NPopconfirm>
    </div>
  </div>
</template>

<script setup lang="ts">
import TooltipWithIcon from '@renderer-shared/components/TooltipWithIcon.vue'
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { WarningOutline } from '@vicons/ionicons5'
import { TranslationComponent, useTranslation } from 'i18next-vue'
import {
  NButton,
  NCheckbox,
  NIcon,
  NInputNumber,
  NPopconfirm,
  NRadio,
  NRadioGroup,
  NScrollbar,
  NSpin
} from 'naive-ui'

import BlueEssence from '../blue-essence/BlueEssence.vue'
import type { ShoppingList } from './plan'
import type { Catalog, PurchaseJob, PurchaseProgress, PurchaseSummary } from './purchase'
import { usePurchaseChampionName } from './usePurchaseChampionName'

defineProps<{
  catalog?: Catalog
  job?: PurchaseJob
  canBuy: boolean
  disabled: boolean

  review?: PurchaseSummary
  progress?: PurchaseProgress
  stopping?: boolean
}>()

const budget = defineModel<number | null>('budget', { required: true })
const skipFree = defineModel<boolean>('skipFree', { required: true })
const strategy = defineModel<ShoppingList['strategy']>('strategy', { required: true })

const emit = defineEmits<{
  review: []
  cancel: []
  confirm: []
  stop: []
}>()

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.purchase' })
const championName = usePurchaseChampionName()

const handleReviewChange = (show: boolean) => {
  if (show) {
    emit('review')
  } else {
    emit('cancel')
  }
}
</script>
