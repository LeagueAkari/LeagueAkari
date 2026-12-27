<template>
  <SettingsSection :setting-id="settingId" :title="t('disenchant.title')">
    <div v-if="items.length" class="p-3">
      <LootGrid
        :items="items"
        :disabled="disabled"
        @quantity="(item, count) => (item.selected = count)"
      >
        <template #icon="{ item }">
          <ChampionIcon :champion-id="item.championId" class="size-12 rounded-md" />
        </template>
        <template #default="{ item }">
          <NEllipsis class="max-w-full">{{ item.name }}</NEllipsis>
          <span class="text-la-fg/70 inline-flex items-center gap-1">
            <BlueEssence :amount="item.value" />
            <NTag v-if="item.owned" size="tiny" :bordered="false">{{ t('disenchant.owned') }}</NTag>
          </span>
        </template>
      </LootGrid>
    </div>
    <div v-else class="text-la-fg/65 flex min-h-20 items-center justify-center text-xs">
      <NSpin v-if="loading" :size="18" />
      <span v-else-if="!connected">{{ t('disconnected') }}</span>
      <span v-else>{{ t(shards ? 'disenchant.empty' : 'loadFailed') }}</span>
    </div>

    <div class="border-la-line/10 flex flex-wrap items-center gap-2 border-t p-3">
      <NCheckbox
        size="small"
        :disabled="disabled || !total"
        :checked="plan.count > 0 && plan.count === total"
        :indeterminate="plan.count > 0 && plan.count < total"
        @update:checked="selectAll"
      >
        <span class="inline-flex items-center gap-1.5">
          {{ t('selectAll') }}
          <span class="text-la-fg/60 tabular-nums">{{ plan.count }} / {{ total }}</span>
        </span>
      </NCheckbox>

      <div class="ml-auto flex items-center gap-3">
        <span v-if="plan.count" class="text-la-fg/80 flex items-center gap-1 text-xs">
          {{ t('disenchant.estimate') }}
          <BlueEssence :amount="plan.essence" />
        </span>
        <NPopconfirm
          :show="reviewing"
          placement="top-end"
          :show-icon="false"
          :positive-text="t('disenchant.confirm')"
          :negative-text="t('cancel')"
          @update:show="setReviewing"
          @positive-click="confirm"
        >
          <template #trigger>
            <NButton
              size="small"
              type="primary"
              :loading="submitting"
              :disabled="disabled || !plan.count"
            >
              {{ t('disenchant.action') }}
            </NButton>
          </template>
          {{ t('disenchant.prompt', { count: reviewCount }) }}
        </NPopconfirm>
      </div>
    </div>
  </SettingsSection>
</template>

<script setup lang="ts">
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NEllipsis, NPopconfirm, NSpin, NTag } from 'naive-ui'
import { computed, onDeactivated, ref, watch } from 'vue'

import BlueEssence from '../../blue-essence/BlueEssence.vue'
import LootGrid from '../LootGrid.vue'
import { type ChampionShard, type DisenchantPlan, planDisenchant } from './disenchant'

const props = defineProps<{
  settingId?: string
  connected: boolean
  shards?: ChampionShard[]
  loading?: boolean
  submitting?: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  disenchant: [plan: DisenchantPlan]
}>()

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.loot' })
const items = ref<(ChampionShard & { selected: number })[]>([])
const reviewing = ref(false)
const reviewCount = ref(0)
const disabled = computed(
  () => props.disabled || props.loading || props.submitting || reviewing.value
)

const total = computed(() => items.value.reduce((sum, item) => sum + item.count, 0))
const plan = computed(() => planDisenchant(items.value))

const selectAll = (checked: boolean) => {
  for (const item of items.value) {
    item.selected = checked ? item.count : 0
  }
}

const setReviewing = (show: boolean) => {
  reviewing.value = show
  if (show) {
    reviewCount.value = plan.value.count
  }
}

const confirm = () => {
  if (reviewing.value) {
    emit('disenchant', plan.value)
    selectAll(false)
  }
}

watch(
  () => props.shards,
  (shards) => {
    reviewing.value = false

    // 只保留库存中仍然存在的勾选数量，新获得的碎片默认不选。
    const selected = new Map(items.value.map((item) => [item.id, item.selected]))
    items.value = (shards ?? []).map((item) => ({
      ...item,
      selected: Math.min(selected.get(item.id) ?? 0, item.count)
    }))
  },
  { immediate: true }
)

onDeactivated(() => {
  reviewing.value = false
})
</script>
