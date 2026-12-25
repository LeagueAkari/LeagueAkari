<template>
  <div
    ref="element"
    class="group bg-la-tint/3 hover:bg-la-tint/6 dark:bg-la-tint/4 dark:hover:bg-la-tint/7 box-border flex min-w-0 items-center gap-1.5 rounded border border-transparent px-1 py-1 transition-[background-color,border-color,box-shadow,opacity] select-none"
    :class="{
      'border-akari-500/35 bg-akari-500/7 dark:border-akari-400/30 dark:bg-akari-400/10':
        isDropTarget && !isDragSource,
      'opacity-55 shadow-lg shadow-black/15 dark:shadow-black/35': isDragSource,
      'opacity-55': champion.fallback,
      'brightness-50': champion.unavailable
    }"
    :data-unavailable="champion.unavailable || undefined"
    :data-fallback="champion.fallback || undefined"
  >
    <button
      ref="handle"
      type="button"
      class="focus-visible:outline-akari-500 text-la-fg/35 m-0 inline-flex size-6 shrink-0 cursor-grab items-center justify-center rounded border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-1 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-35"
      :disabled="disabled"
    >
      <NIcon size="16"><ReOrderDotsVertical20Regular /></NIcon>
    </button>

    <span
      class="text-la-fg/35 w-4 shrink-0 text-center text-[10px] font-medium [font-variant-numeric:tabular-nums]"
    >
      {{ index + 1 }}
    </span>

    <span
      v-if="champion.fallback"
      aria-hidden="true"
      class="bg-la-tint/10 size-6 shrink-0 rounded"
    />
    <ChampionIcon
      v-else
      :champion-id="champion.id"
      :stretched="false"
      class="size-6 shrink-0 rounded"
      :class="{ 'opacity-60': muted }"
    />

    <span
      class="text-la-fg/78 dark:text-la-fg/82 min-w-0 flex-1 truncate text-xs font-medium"
      :class="{ '[font-variant-numeric:tabular-nums]': champion.fallback, 'opacity-60': muted }"
    >
      {{ championLabel }}
    </span>

    <slot />

    <NButton
      quaternary
      circle
      size="tiny"
      class="shrink-0 opacity-45 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      :disabled="disabled"
      @click.stop="emit('remove')"
    >
      <template #icon>
        <NIcon>
          <Dismiss20Regular />
        </NIcon>
      </template>
    </NButton>
  </div>
</template>

<script setup lang="ts">
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { Dismiss20Regular, ReOrderDotsVertical20Regular } from '@vicons/fluent'
import { useSortable } from '@dnd-kit/vue/sortable'
import { NButton, NIcon } from 'naive-ui'
import { computed, useTemplateRef, watch } from 'vue'

import type { OrderedChampionRowOption } from './types'

const props = withDefaults(
  defineProps<{
    champion: OrderedChampionRowOption
    index: number
    muted?: boolean
    active?: boolean
    disabled?: boolean
  }>(),
  {
    disabled: false
  }
)

const emit = defineEmits<{
  remove: []
}>()

const element = useTemplateRef<HTMLElement>('element')
const handle = useTemplateRef<HTMLElement>('handle')

watch(
  [element, () => props.active],
  ([row, active]) => {
    if (active && row) {
      const options = { container: 'nearest', block: 'nearest' } as const
      row.scrollIntoView(options)
    }
  },
  { flush: 'post' }
)

const championLabel = computed(() =>
  props.champion.fallback ? props.champion.id.toString() : props.champion.name
)

const { isDragSource, isDropTarget } = useSortable({
  id: computed(() => props.champion.id),
  index: computed(() => props.index),
  group: 'ordered-champion-selector',
  type: 'ordered-champion',
  accept: 'ordered-champion',
  element,
  handle,
  disabled: computed(() => props.disabled),
  data: computed(() => ({ championId: props.champion.id }))
})
</script>
