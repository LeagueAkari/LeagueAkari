<template>
  <DragDropProvider :modifiers="dragModifiers" @drag-end="handleDragEnd">
    <div
      class="flex h-[min(56vh,26rem)] min-h-72 min-w-0 flex-col overflow-hidden"
      :aria-disabled="disabled"
    >
      <div class="border-la-line/10 flex h-10 shrink-0 items-center gap-1 border-b px-3">
        <NInput
          :value="filterInput"
          :class="$slots.filters ? 'w-44! min-w-24' : 'max-w-60 min-w-36 flex-1'"
          clearable
          size="tiny"
          :disabled="loading || !!candidatePlaceholder"
          :placeholder="t('automation.orderedChampionList.searchForChampion')"
          @update:value="handleFilterUpdate"
          @compositionstart="handleFilterCompositionStart"
          @compositionend="handleFilterCompositionEnd"
        >
          <template #prefix>
            <NIcon :component="SearchIcon" />
          </template>
        </NInput>
        <ChampionPositionFilter v-if="hasPositionData" v-model="selectedPosition" />
        <slot name="filters" />
      </div>

      <div
        class="divide-la-line/10 grid min-h-0 flex-1 grid-cols-[minmax(0,5fr)_minmax(0,4fr)] divide-x"
      >
        <section class="flex min-w-0 flex-col overflow-hidden">
          <div
            class="border-la-line/10 flex h-9 shrink-0 items-center justify-between gap-2 border-b px-3"
          >
            <span
              class="text-la-fg/82 dark:text-la-fg/88 shrink-0 text-xs font-semibold whitespace-nowrap"
            >
              {{ t('automation.orderedChampionList.candidateTitle') }}
            </span>
            <span
              v-if="champions.length"
              class="text-la-fg/42 shrink-0 text-right text-[10px] [font-variant-numeric:tabular-nums]"
            >
              {{ selectedChampionIds.length }} / {{ champions.length }}
            </span>
          </div>

          <div
            v-if="candidatePlaceholder || loading"
            class="text-la-fg/50 flex min-h-0 flex-1 items-center justify-center gap-2 px-4 text-center text-xs leading-5"
            role="status"
          >
            <NSpin v-if="loading" :size="14" />
            {{ candidatePlaceholder || t('automation.orderedChampionList.loading') }}
          </div>

          <div
            v-else-if="!filteredChampions.length"
            class="text-la-fg/40 flex min-h-0 flex-1 items-center justify-center px-4 text-center text-xs"
          >
            {{ t('automation.orderedChampionList.emptyCandidates') }}
          </div>

          <NScrollbar
            v-else
            ref="candidateScrollbar"
            class="min-h-0 flex-1"
            content-class="box-border py-1"
            @scroll="candidateVirtualContainerProps.onScroll"
          >
            <div v-bind="candidateVirtualWrapperProps" class="flex flex-col">
              <div
                v-for="{ data: champion } in virtualChampions"
                :key="champion.id"
                class="mb-0.5 box-border h-8 shrink-0 px-2"
              >
                <NCheckbox
                  class="candidate-checkbox hover:bg-la-tint/4 dark:hover:bg-la-tint/5 box-border h-full w-full rounded px-1.5 py-1 transition-colors"
                  :class="{
                    'bg-la-tint/4 dark:bg-la-tint/6': selectedPositionById.has(champion.id)
                  }"
                  :checked="selectedPositionById.has(champion.id)"
                  :disabled="disabled"
                  :data-unavailable="champion.unavailable || undefined"
                  @update:checked="(checked) => updateChampionSelection(champion.id, checked)"
                >
                  <span
                    class="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    :class="{ 'brightness-50': champion.unavailable, 'opacity-60': champion.muted }"
                  >
                    <ChampionIcon
                      :champion-id="champion.id"
                      :stretched="false"
                      class="size-6 shrink-0 rounded"
                    />
                    <span class="min-w-0 truncate text-xs font-medium">
                      {{ champion.name }}
                    </span>
                    <slot name="candidateSuffix" :champion="champion" />
                  </span>
                </NCheckbox>
              </div>
            </div>
          </NScrollbar>
        </section>

        <section class="flex min-w-0 flex-col overflow-hidden">
          <div
            class="border-la-line/10 flex h-9 shrink-0 items-center justify-between gap-2 border-b px-3"
          >
            <div class="flex min-w-0 items-center gap-1.5">
              <span class="text-la-fg/82 dark:text-la-fg/88 truncate text-xs font-semibold">
                {{ t('automation.orderedChampionList.selectedTitle') }}
              </span>
              <slot name="selectedTitleSuffix" />
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <NPopconfirm
                type="warning"
                placement="top-end"
                :flip="false"
                :show-icon="false"
                :disabled="disabled || !selectedChampionIds.length"
                :positive-text="t('automation.orderedChampionList.confirmClear')"
                :negative-text="t('automation.orderedChampionList.cancel')"
                :positive-button-props="{ type: 'warning', size: 'tiny' }"
                :negative-button-props="{ size: 'tiny' }"
                @positive-click="clearSelectedChampions"
              >
                <template #trigger>
                  <NButton
                    text
                    size="tiny"
                    class="cursor-pointer"
                    :disabled="disabled || !selectedChampionIds.length"
                    :focusable="false"
                  >
                    {{ t('automation.orderedChampionList.clear') }}
                  </NButton>
                </template>
                {{ t('automation.orderedChampionList.clearConfirm') }}
              </NPopconfirm>
              <span
                class="text-la-fg/42 shrink-0 text-right text-[10px] [font-variant-numeric:tabular-nums]"
              >
                {{ selectedChampionIds.length }}
              </span>
            </div>
          </div>

          <div
            v-if="!selectedChampions.length"
            class="text-la-fg/40 flex min-h-0 flex-1 items-center justify-center px-4 text-center text-xs leading-5"
          >
            {{ t('automation.orderedChampionList.emptySelected') }}
          </div>

          <NScrollbar v-else ref="selectedScrollbar" class="min-h-0 flex-1">
            <div class="box-border flex w-full flex-col gap-0.5 p-2 pt-1">
              <SortableChampionRow
                v-for="(champion, index) in selectedChampions"
                :key="champion.id"
                :champion="champion"
                :index="index"
                :muted="!champion.fallback && muteSelectedChampion?.(champion.id)"
                :active="champion.id === activeChampionId"
                :disabled="disabled"
                @remove="removeChampion(champion.id)"
              >
                <slot name="selectedSuffix" :champion="champion" />
              </SortableChampionRow>
            </div>
          </NScrollbar>
        </section>
      </div>
    </div>
  </DragDropProvider>
</template>

<script setup lang="ts">
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { useChampionNameMatch } from '@renderer-shared/composables/useChampionNameMatch'
import { useCompositionAwareInput } from '@renderer-shared/composables/useCompositionAwareInput'
import { useScrollbarViewport } from '@renderer-shared/composables/useScrollbarViewport'
import { useScrollFollow } from '@renderer-shared/composables/useScrollFollow'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { RestrictToVerticalAxis } from '@dnd-kit/abstract/modifiers'
import { DragDropProvider, type DragEndEvent } from '@dnd-kit/vue'
import { isSortable } from '@dnd-kit/vue/sortable'
import { Search as SearchIcon } from '@vicons/carbon'
import { useVirtualList } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NIcon, NInput, NPopconfirm, NScrollbar, NSpin } from 'naive-ui'
import { computed, nextTick, ref, watch, watchEffect } from 'vue'

import ChampionPositionFilter from './ChampionPositionFilter.vue'
import SortableChampionRow from './SortableChampionRow.vue'
import type {
  OrderedChampionOption,
  OrderedChampionPosition,
  OrderedChampionRowOption
} from './types'

const props = withDefaults(
  defineProps<{
    champions: OrderedChampionOption[]
    candidatePlaceholder?: string
    loading?: boolean
    disabled?: boolean
    filterChampion?: (champion: OrderedChampionOption) => boolean
    muteSelectedChampion?: (id: number) => boolean
    activeChampionId?: number
  }>(),
  {
    loading: false,
    disabled: false
  }
)

const selectedChampionIds = defineModel<number[]>({ default: () => [] })
const { t } = useTranslation()
const resources = useAkariResourceProvider()
const { match } = useChampionNameMatch()
const dragModifiers = [RestrictToVerticalAxis]
const candidateViewport = useScrollbarViewport('candidateScrollbar')
const selectedViewport = useScrollbarViewport('selectedScrollbar')
const selectedPosition = ref<OrderedChampionPosition | null>(null)
const {
  inputValue: filterInput,
  committedValue: filterQuery,
  handleUpdateValue: handleFilterUpdate,
  handleCompositionStart: handleFilterCompositionStart,
  handleCompositionEnd: handleFilterCompositionEnd
} = useCompositionAwareInput()

useScrollFollow(() => (props.activeChampionId === undefined ? selectedViewport.value : null), {
  threshold: 4,
  behavior: 'smooth'
})

const championById = computed(
  () => new Map(props.champions.map((champion) => [champion.id, champion]))
)

const hasPositionData = computed(() =>
  props.champions.some((champion) => champion.positions?.length)
)

const filteredChampions = computed(() => {
  const pattern = filterQuery.value.trim()

  return props.champions.filter((champion) => {
    if (props.filterChampion && !props.filterChampion(champion)) {
      return false
    }

    if (selectedPosition.value && !champion.positions?.includes(selectedPosition.value)) {
      return false
    }

    return !pattern || match(pattern, champion.name, champion.id)
  })
})

const {
  list: virtualChampions,
  containerProps: candidateVirtualContainerProps,
  wrapperProps: candidateVirtualWrapperProps,
  scrollTo: scrollCandidateTo
} = useVirtualList(filteredChampions, {
  itemHeight: 34,
  overscan: 6
})

watchEffect(() => {
  candidateVirtualContainerProps.ref.value = candidateViewport.value
})

watch([filterQuery, selectedPosition, () => props.filterChampion], () => {
  nextTick(() => scrollCandidateTo(0))
})

const selectedPositionById = computed(
  () => new Map(selectedChampionIds.value.map((id, index) => [id, index + 1]))
)

const selectedChampions = computed<OrderedChampionRowOption[]>(() =>
  selectedChampionIds.value.map((id) => {
    const champion = championById.value.get(id)
    if (champion) {
      return champion
    }

    const name = resources.champions.name(id)
    return { id, name, fallback: name === String(id) }
  })
)

const updateChampionSelection = (id: number, selected: boolean) => {
  if (props.disabled) {
    return
  }

  if (!selected) {
    removeChampion(id)
    return
  }

  if (selectedPositionById.value.has(id)) {
    return
  }

  selectedChampionIds.value = [...selectedChampionIds.value, id]
}

const removeChampion = (id: number) => {
  if (props.disabled) {
    return
  }

  selectedChampionIds.value = selectedChampionIds.value.filter((championId) => championId !== id)
}

const clearSelectedChampions = () => {
  if (props.disabled) {
    return
  }

  selectedChampionIds.value = []
}

const handleDragEnd = (event: DragEndEvent) => {
  if (props.disabled || event.canceled) {
    return
  }

  const { source } = event.operation

  if (!isSortable(source) || source.initialIndex === source.index) {
    return
  }

  const nextValue = [...selectedChampionIds.value]
  const [movedChampionId] = nextValue.splice(source.initialIndex, 1)

  if (movedChampionId === undefined) {
    return
  }

  nextValue.splice(source.index, 0, movedChampionId)
  selectedChampionIds.value = nextValue
}
</script>

<style scoped>
.candidate-checkbox :deep(.n-checkbox__label) {
  min-width: 0;
  flex: 1;
}
</style>
