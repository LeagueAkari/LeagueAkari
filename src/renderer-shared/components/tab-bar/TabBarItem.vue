<template>
  <div
    ref="element"
    class="tab-bar-item group"
    :class="{ 'is-active': active, 'is-dragging': isDragSource }"
    :data-tab-id="tab.id"
    :style="{ '--tab-width': `${width}px`, '--tab-action-count': actions.length }"
    @contextmenu="emit('contextmenu', $event)"
  >
    <div class="tab-bar-item-viewport">
      <div class="tab-bar-tab" :class="{ 'is-active': active, 'is-dragging': isDragSource }">
        <NPopover
          trigger="hover"
          placement="top"
          :delay="TAB_INPUT.tooltipDelayMs"
          :disabled="isDragSource || !slots.tooltip"
        >
          <template #trigger>
            <button
              ref="handle"
              type="button"
              role="tab"
              class="tab-bar-label cursor-pointer"
              :aria-selected="active"
              :tabindex="active ? 0 : -1"
              @click="emit('activate')"
              @dblclick="emit('closeShortcut')"
              @mouseup.middle="emit('closeShortcut')"
              @keydown="emit('keydown', $event)"
            >
              <slot name="prefix" :tab="tab" :active="active" />
              <span
                v-if="tab.icon || slots.icon"
                class="tab-bar-icon flex size-3.5 shrink-0 items-center justify-center"
              >
                <slot name="icon" :tab="tab" :active="active">
                  <component :is="tab.icon" v-if="tab.icon" class="size-3.5 shrink-0" />
                </slot>
              </span>
              <MarqueeText :playing="hovered" class="flex-1 text-left">
                <slot name="text" :tab="tab" :active="active">{{ tab.name }}</slot>
              </MarqueeText>
            </button>
          </template>
          <slot name="tooltip" :tab="tab" :active="active" />
        </NPopover>

        <div
          class="tab-bar-actions pointer-events-none absolute inset-y-0 right-1 flex items-center"
        >
          <NPopover
            v-for="action in actions"
            :key="action.id"
            trigger="hover"
            placement="top"
            :delay="TAB_INPUT.tooltipDelayMs"
            :disabled="isDragSource"
          >
            <template #trigger>
              <button
                type="button"
                data-tab-action
                class="tab-bar-action"
                :aria-label="action.label"
                :disabled="action.disabled || action.loading"
                @click.stop="action.onClick(tab)"
              >
                <component
                  :is="action.icon"
                  class="size-3.5"
                  :class="{ 'motion-safe:animate-spin': action.loading }"
                />
              </button>
            </template>
            {{ action.label }}
          </NPopover>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSortable } from '@dnd-kit/vue/sortable'
import MarqueeText from '@renderer-shared/components/MarqueeText.vue'
import { useElementHover } from '@vueuse/core'
import { NPopover } from 'naive-ui'
import { computed, useTemplateRef } from 'vue'

import type { TabBarTab } from './tab-order'
import { TAB_INPUT, TAB_MOTION } from './tab-settings'

const { tab, index, active, width } = defineProps<{
  tab: TabBarTab
  index: number
  active: boolean
  width: number
}>()

const slots = defineSlots<{
  prefix(props: { tab: TabBarTab; active: boolean }): unknown
  icon(props: { tab: TabBarTab; active: boolean }): unknown
  tooltip(props: { tab: TabBarTab; active: boolean }): unknown
  text(props: { tab: TabBarTab; active: boolean }): unknown
}>()

const emit = defineEmits<{
  activate: []
  closeShortcut: []
  keydown: [event: KeyboardEvent]
  contextmenu: [event: MouseEvent]
}>()

const element = useTemplateRef<HTMLElement>('element')
const handle = useTemplateRef<HTMLElement>('handle')
const hovered = useElementHover(element)

defineExpose({
  getElement: () => element.value,
  focus: () => handle.value?.focus({ preventScroll: true })
})

const actions = computed(() =>
  (tab.actions ?? []).filter((action) => action.kind !== 'close' || tab.closable !== false)
)

const isFixed = computed(() => tab.fixedPosition !== undefined)

const { isDragSource } = useSortable({
  id: computed(() => tab.id),
  index: computed(() => index),
  disabled: isFixed,
  element: computed(() => (isFixed.value ? undefined : element.value)),
  handle: computed(() => (isFixed.value ? undefined : handle.value)),
  group: computed(() => (isFixed.value ? 'akari-fixed-tabs' : 'akari-tab-bar')),
  type: computed(() => (isFixed.value ? 'akari-fixed-tab' : 'akari-tab')),
  accept: 'akari-tab',
  transition: { duration: TAB_MOTION.sortMs, easing: 'ease-out', idle: false }
})
</script>
