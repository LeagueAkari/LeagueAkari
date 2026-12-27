<template>
  <SettingsSection :setting-id="settingId" :title="t('title')">
    <template #headerSuffix>
      <div class="flex items-center gap-3 text-xs">
        <NTooltip v-if="catalog" :disabled="!error">
          <template #trigger>
            <span class="flex items-center gap-1.5">
              <NIcon v-if="error" :component="WarningOutline" />
              <BlueEssence :amount="catalog.balance" />
            </span>
          </template>
          <span v-if="error">{{ t(error) }}</span>
        </NTooltip>
        <NButton
          text
          size="tiny"
          :loading="job === 'loading'"
          :disabled="!connected || busy"
          @click="emit('refresh')"
        >
          <template #icon><NIcon :component="Renew" /></template>
          {{ t('refresh') }}
        </NButton>
      </div>
    </template>

    <div class="border-la-line/10 border-b p-3">
      <PurchasePresets :editor="editor" :disabled="busy || !presetsReady" />
    </div>

    <OrderedChampionSelector
      v-model="ids"
      :champions="options"
      :active-champion-id="progress?.champion.id"
      :filter-champion="filterChampion"
      :mute-selected-champion="(id) => !!selectedStatus(id)"
      :candidate-placeholder="candidatePlaceholder"
      :loading="!catalog && !candidatePlaceholder"
      :disabled="busy"
    >
      <template #filters>
        <NSelect
          v-model:value="filter"
          size="tiny"
          class="ml-1 w-32!"
          :options="filterOptions"
          :disabled="!catalog"
        />
      </template>
      <template #candidateSuffix="{ champion }">
        <ChampionOfferTag v-if="catalog" :catalog="catalog" :champion-id="champion.id" />
        <BlueEssence
          class="text-la-fg/80 ml-auto text-xs"
          :amount="catalog?.offers.get(champion.id)?.price"
        />
      </template>
      <template #selectedTitleSuffix>
        <BlueEssence
          v-if="selection"
          class="text-la-fg/80 text-xs"
          :amount="selection.selectionTotal"
          :warning="!!overLimitIds?.size"
        />
      </template>
      <template v-if="catalog" #selectedSuffix="{ champion }">
        <span
          v-if="progress?.champion.id === champion.id"
          class="text-la-accent shrink-0 text-xs font-medium"
        >
          {{ t('buying') }}
        </span>
        <span v-else-if="selectedStatus(champion.id)" class="text-la-fg/50 shrink-0 text-xs">
          {{ selectedStatus(champion.id) }}
        </span>
        <BlueEssence
          v-else-if="catalog.offers.has(champion.id)"
          class="text-la-fg/80 text-xs"
          :amount="catalog.offers.get(champion.id)?.price"
          :warning="overLimitIds?.has(champion.id)"
        />
      </template>
    </OrderedChampionSelector>

    <PurchaseActions
      v-model:skip-free="skipFree"
      v-model:strategy="strategy"
      v-model:budget="budget"
      :catalog="catalog"
      :job="job"
      :disabled="busy"
      :can-buy="!!selection?.items.length"
      :review="review"
      :progress="progress"
      :stopping="stopping"
      @review="emit('review', selection!)"
      @cancel="emit('cancel')"
      @confirm="emit('confirm')"
      @stop="emit('stop')"
    />
  </SettingsSection>
</template>

<script setup lang="ts">
import {
  OrderedChampionSelector,
  type OrderedChampionOption,
  type OrderedChampionPosition
} from '@renderer-shared/components/ordered-champion-selector'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { Renew } from '@vicons/carbon'
import { WarningOutline } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NButton, NIcon, NSelect, NTooltip } from 'naive-ui'
import { computed, ref } from 'vue'

import BlueEssence from '../blue-essence/BlueEssence.vue'
import ChampionOfferTag from './ChampionOfferTag.vue'
import PurchaseActions from './PurchaseActions.vue'
import PurchasePresets from './PurchasePresets.vue'
import { type ShoppingList, byPrice, planPurchases, skipReason } from './plan'
import type { Catalog, PurchaseJob, PurchaseProgress, PurchaseSummary } from './purchase'
import { usePurchaseChampionName } from './usePurchaseChampionName'
import type { PurchasePresetEditor } from './usePurchasePresets'

const props = defineProps<{
  settingId?: string
  editor: PurchasePresetEditor
  presetsReady: boolean

  connected: boolean
  catalog?: Catalog
  error?: string
  positionsFor?: (id: number) => OrderedChampionPosition[]

  job?: PurchaseJob
  review?: PurchaseSummary
  progress?: PurchaseProgress
  stopping?: boolean
}>()

const emit = defineEmits<{
  refresh: []
  review: [order: PurchaseSummary]
  cancel: []
  confirm: []
  stop: []
}>()

const ids = defineModel<number[]>('ids', { required: true })
const budget = defineModel<number | null>('budget', { required: true })
const skipFree = defineModel<boolean>('skipFree', { required: true })
const strategy = defineModel<ShoppingList['strategy']>('strategy', { required: true })

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.purchase' })
const championName = usePurchaseChampionName()

const busy = computed(() => props.editor.saving || !!props.job || !!props.review)

const selection = computed(() => {
  if (!props.catalog || !ids.value.length) {
    return
  }

  return planPurchases(props.catalog.offers, props.catalog.balance, {
    championIds: ids.value,
    budget: budget.value,
    skipFree: skipFree.value,
    strategy: strategy.value
  })
})

// 购买过程中已拥有的英雄会变化，仍按确认时的订单标记超出限额的英雄。
const overLimitIds = computed(
  () => (props.progress?.order ?? props.review ?? selection.value)?.overLimitIds
)

const candidatePlaceholder = computed(() => {
  if (!props.connected) {
    return t('disconnected')
  }

  return !props.catalog && props.error ? t(props.error) : undefined
})

const filter = ref('all')
const filterOptions = ['all', 'missing', 'affordable', 'free', 'owned'].map((value) => ({
  value,
  label: () => t(`filter.${value}`)
}))

const options = computed<OrderedChampionOption[]>(() => {
  if (!props.catalog) {
    return []
  }

  return [...props.catalog.offers.values()].sort(byPrice).map((offer) => ({
    id: offer.id,
    name: championName(offer),
    muted: offer.owned,
    positions: props.positionsFor?.(offer.id)
  }))
})

const filterChampion = computed(() => {
  const selected = filter.value

  return ({ id }: OrderedChampionOption) => {
    const { offers, balance } = props.catalog!
    const offer = offers.get(id)!

    switch (selected) {
      case 'missing':
        return !offer.owned
      case 'owned':
        return offer.owned
      case 'free':
        return !offer.owned && offer.free
      case 'affordable':
        return !skipReason(offer, skipFree.value) && offer.price <= balance
      default:
        return true
    }
  }
})

const selectedStatus = (id: number) => {
  const reason = skipReason(props.catalog?.offers.get(id), skipFree.value)

  return reason ? t(reason) : ''
}
</script>
