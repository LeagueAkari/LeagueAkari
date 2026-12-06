<template>
  <HorizontalExpand :show="items.length > 0" class="h-full">
    <div class="flex h-full items-center pr-1">
      <NPopover
        v-model:show="popoverShow"
        raw
        trigger="click"
        placement="bottom-end"
        :show-arrow="false"
        :theme-overrides="popoverThemeOverrides"
        :z-index="TITLE_BAR_POPOVER_Z_INDEX"
      >
        <template #trigger>
          <span class="flex">
            <NTooltip :disabled="!compact" :z-index="TITLE_BAR_POPOVER_Z_INDEX">
              <template #trigger>
                <button
                  type="button"
                  :class="[
                    'flex h-6 shrink-0 cursor-pointer appearance-none items-center gap-1 rounded-md',
                    'bg-la-link border border-white/20 shadow-xs dark:border-black/10',
                    'text-la-bg font-[inherit] text-xs leading-none font-normal whitespace-nowrap',
                    'outline-hidden transition hover:brightness-105 active:brightness-95',
                    'focus-visible:ring-la-link focus-visible:ring-2 focus-visible:ring-offset-1',
                    '[-webkit-app-region:no-drag]',
                    compact ? 'w-7 justify-center p-0' : 'px-2'
                  ]"
                  :aria-label="automationTriggerLabel"
                  aria-haspopup="dialog"
                >
                  <NIcon class="shrink-0 text-sm text-inherit" aria-hidden="true">
                    <Flash20FilledIcon />
                  </NIcon>
                  <span v-if="!compact">{{ automationTriggerLabel }}</span>
                </button>
              </template>
              {{ automationTriggerLabel }}
            </NTooltip>
          </span>
        </template>

        <section
          :class="[
            'border-la-line/10 bg-la-surface w-80 overflow-hidden rounded-lg border shadow-lg',
            'text-la-text',
            '[-webkit-app-region:no-drag]'
          ]"
          role="dialog"
          :aria-label="t('titlebar.automation.title')"
        >
          <div class="px-3 py-2 text-sm font-semibold">
            {{ t('titlebar.automation.title') }}
          </div>

          <NScrollbar class="max-h-[min(26rem,calc(100vh-6rem))]">
            <div class="p-1">
              <button
                v-for="item in items"
                :key="item.id"
                type="button"
                :class="[
                  'flex min-h-10 w-full cursor-pointer appearance-none items-center gap-2 rounded-md',
                  'border-0 bg-transparent px-2 py-1.5 text-left font-[inherit] text-xs text-inherit',
                  'hover:bg-la-tint/5 active:bg-la-tint/10 outline-hidden transition-colors',
                  'focus-visible:ring-la-link focus-visible:ring-2 focus-visible:ring-inset'
                ]"
                @click="handleSelect(item.id)"
              >
                <span
                  class="bg-la-link size-1.5 shrink-0 rounded-full shadow-sm"
                  aria-hidden="true"
                />
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="truncate leading-4 font-medium">{{ item.label }}</span>
                  <span v-if="item.detail" class="text-la-fg/50 truncate leading-4">
                    {{ item.detail }}
                  </span>
                </span>
                <NIcon class="text-la-fg/40 shrink-0 text-xs" aria-hidden="true">
                  <ChevronRight12RegularIcon />
                </NIcon>
              </button>
            </div>
          </NScrollbar>
        </section>
      </NPopover>
    </div>
  </HorizontalExpand>
</template>

<script setup lang="ts">
import HorizontalExpand from '@renderer-shared/components/HorizontalExpand.vue'
import {
  ChevronRight12Regular as ChevronRight12RegularIcon,
  Flash20Filled as Flash20FilledIcon
} from '@vicons/fluent'
import { useTranslation } from 'i18next-vue'
import { NIcon, NPopover, NScrollbar, NTooltip } from 'naive-ui'
import { computed } from 'vue'

import type { AutomationStatusItem } from './types'

const TITLE_BAR_POPOVER_Z_INDEX = 75000
const popoverThemeOverrides = {
  boxShadow: 'none'
}

const props = defineProps<{
  compact: boolean
  items: readonly AutomationStatusItem[]
}>()
const emit = defineEmits<{
  select: [id: string]
}>()
const popoverShow = defineModel<boolean>('open', { default: false })

const { t } = useTranslation()
const automationTriggerLabel = computed(() =>
  t('titlebar.automation.trigger', { count: props.items.length })
)

const handleSelect = (id: string) => {
  popoverShow.value = false
  emit('select', id)
}
</script>
