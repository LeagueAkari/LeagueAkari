<template>
  <SettingsSection :setting-id="settingId" :title="t('title')">
    <template #headerSuffix>
      <span
        v-if="inventory"
        class="text-la-fg/80 mr-3 flex items-center gap-1.5 text-xs tabular-nums"
      >
        <NIcon :component="KeyOutline" :size="14" />
        {{ t('keys') }} {{ inventory.keys }}
      </span>
      <NButton
        text
        size="tiny"
        :loading="loading"
        :disabled="!connected || busy || reviewing"
        @click="emit('refresh')"
      >
        <template #icon><NIcon :component="Renew" /></template>
        {{ t('refresh') }}
      </NButton>
    </template>

    <OpenLootGrid
      v-if="inventory"
      :items="items"
      :keys="inventory.keys"
      :disabled="disabled || continuous"
      @select="select"
      @quantity="setQuantity"
    />
    <div v-else class="text-la-fg/65 flex min-h-20 items-center justify-center text-xs">
      <NSpin v-if="loading" :size="18" />
      <span v-else>{{ t(connected ? 'loadFailed' : 'disconnected') }}</span>
    </div>

    <div class="border-la-line/10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t p-3">
      <NCheckbox
        size="small"
        :disabled="disabled || continuous || !items.length"
        :checked="allSelected"
        :indeterminate="!allSelected && items.some((item) => item.selected > 0)"
        @update:checked="select(items, $event)"
      >
        {{ t('selectAll') }}
      </NCheckbox>
      <TooltipWithIcon class="text-la-fg/60 text-xs">
        <NCheckbox
          v-model:checked="continuous"
          size="small"
          :disabled="disabled"
          :theme-overrides="{ labelPadding: '0 0 0 8px' }"
        >
          {{ t('continuous') }}
        </NCheckbox>
        <template #tooltip>
          <div class="max-w-64 text-xs leading-relaxed">{{ t('continuousHint') }}</div>
        </template>
      </TooltipWithIcon>

      <div class="ml-auto flex items-center gap-3">
        <template v-if="progress">
          <div class="text-la-fg/70 flex items-center gap-2 text-xs tabular-nums">
            <NSpin :size="14" />
            {{ progress.opened }} / {{ progress.total }}
          </div>
          <NButton secondary size="small" type="warning" :disabled="stopping" @click="emit('stop')">
            {{ t(stopping ? 'stopping' : 'stop') }}
          </NButton>
        </template>
        <NPopconfirm
          v-else
          v-model:show="reviewing"
          placement="top-end"
          :show-icon="false"
          :positive-text="t('confirm')"
          :negative-text="t('cancel')"
          @positive-click="reviewing && emit('open', options)"
        >
          <template #trigger>
            <NButton type="primary" size="small" :disabled="disabled || !total">
              {{ t('open') }}
            </NButton>
          </template>
          {{ continuous ? t('confirmContinuous') : t('confirmCount', { count: total }) }}
        </NPopconfirm>
      </div>
    </div>
  </SettingsSection>
</template>

<script setup lang="ts">
import TooltipWithIcon from '@renderer-shared/components/TooltipWithIcon.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { Renew } from '@vicons/carbon'
import { KeyOutline } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NIcon, NPopconfirm, NSpin } from 'naive-ui'
import { computed, onDeactivated, reactive, ref, watch } from 'vue'

import OpenLootGrid from './OpenLootGrid.vue'
import type { Container, Inventory } from './catalog'
import { type OpenOptions, type OpenProgress, planOpening, selectedCount } from './open'

const props = defineProps<{
  settingId?: string
  connected: boolean
  inventory?: Inventory
  disabled?: boolean
  loading?: boolean
  progress?: OpenProgress
  stopping?: boolean
}>()

const emit = defineEmits<{
  refresh: []
  open: [options: OpenOptions]
  stop: []
}>()

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.loot' })
const continuous = ref(false)
const quantities = reactive(new Map<string, number>())
const reviewing = ref(false)

const options = computed<OpenOptions>(() =>
  continuous.value ? { mode: 'all' } : { mode: 'selected', quantities }
)
const items = computed(() =>
  (props.inventory?.items ?? []).map((item) => ({
    ...item,
    get selected() {
      return selectedCount(item, options.value)
    }
  }))
)
const allSelected = computed(
  () => items.value.length > 0 && items.value.every((item) => item.selected === item.count)
)
const busy = computed(() => props.disabled || props.loading || !!props.progress)
const disabled = computed(() => !props.inventory || busy.value || reviewing.value)
const total = computed(() =>
  props.inventory ? planOpening(props.inventory, options.value).total : 0
)

const setQuantity = (item: Container, count: number) => {
  if (count === item.count) {
    quantities.delete(item.id)
  } else {
    quantities.set(item.id, count)
  }
}

const select = (items: Container[], checked: boolean) => {
  for (const item of items) {
    setQuantity(item, checked ? item.count : 0)
  }
}

watch([() => props.inventory, () => props.connected], () => {
  reviewing.value = false

  if (!props.connected) {
    continuous.value = false
    quantities.clear()
  }
})

onDeactivated(() => {
  reviewing.value = false
})
</script>
