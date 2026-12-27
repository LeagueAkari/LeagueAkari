<template>
  <div v-if="!items.length" class="text-la-fg/65 flex min-h-20 items-center justify-center text-xs">
    {{ t('empty') }}
  </div>
  <div v-for="group in groups" :key="group.id" class="flex flex-col gap-2 px-3 pb-3 first:pt-3">
    <div class="flex items-center gap-2">
      <NCheckbox
        size="small"
        :checked="group.selected === group.total"
        :indeterminate="group.selected > 0 && group.selected < group.total"
        :disabled="disabled"
        :theme-overrides="{ labelPadding: '0 0 0 8px' }"
        @update:checked="emit('select', group.items, $event)"
      >
        <span class="text-la-fg">{{ t(group.id) }}</span>
      </NCheckbox>
      <span class="text-la-fg/65 text-xs tabular-nums">
        {{ group.selected }} / {{ group.total }}
      </span>
      <span v-if="group.id === 'chests' && !keys" class="text-la-fg/60 text-xs">
        {{ t('noKeys') }}
      </span>
    </div>
    <LootGrid
      :items="group.items"
      :disabled="disabled"
      @quantity="(item, count) => emit('quantity', item, count)"
    >
      <template #icon="{ item }">
        <img
          v-if="!failedIcons.has(item.icon)"
          :src="resources.assets.resolve(item.icon) || undefined"
          class="size-14 object-contain"
          alt=""
          draggable="false"
          @error="failedIcons.add(item.icon)"
        />
        <NIcon v-else :component="Gift" :size="28" class="text-la-fg/60" />
      </template>
      <template #default="{ item }">
        <NEllipsis :line-clamp="2" class="max-w-full">{{ itemLabel(item) }}</NEllipsis>
      </template>
    </LootGrid>
  </div>
</template>

<script setup lang="ts">
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { Gift } from '@vicons/carbon'
import { useTranslation } from 'i18next-vue'
import { NCheckbox, NEllipsis, NIcon } from 'naive-ui'
import { computed, reactive } from 'vue'

import LootGrid from '../LootGrid.vue'
import { type Container, type LootGroup, containerName } from './catalog'

const props = defineProps<{
  items: (Container & { selected: number })[]
  keys: number
  disabled: boolean
}>()

const emit = defineEmits<{
  select: [items: Container[], checked: boolean]
  quantity: [item: Container, count: number]
}>()

const { t } = useTranslation(undefined, { keyPrefix: 'toolkit.loot' })
const resources = useAkariResourceProvider()
const failedIcons = reactive(new Set<string>())

const itemLabel = (item: Container) => {
  const name = containerName(item.id)
  return name ? t(`items.${name}`) : item.label
}

const categories: LootGroup[] = ['capsules', 'chests', 'mysteryIcons', 'other']
const groups = computed(() =>
  categories
    .map((id) => {
      const items = props.items.filter((item) => item.group === id)
      const total = items.reduce((sum, item) => sum + item.count, 0)
      const selected = items.reduce((sum, item) => sum + item.selected, 0)
      return { id, items, total, selected }
    })
    .filter((group) => group.total)
)
</script>
