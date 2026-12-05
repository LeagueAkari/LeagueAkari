<template>
  <NScrollbar
    ref="scrollbar"
    x-scrollable
    class="skin-scroll-row"
    :class="{ 'fade-left': !arrivedState.left, 'fade-right': !arrivedState.right }"
    :theme-overrides="{ height: '4px' }"
    @wheel="handleWheel"
    @pointerdown.capture="resetWheel"
  >
    <div
      ref="row"
      class="flex w-max items-center"
      :class="compact ? 'gap-0.5 p-1' : 'gap-1.5 p-2'"
      @pointermove="handlePointerMove"
      @pointerleave="clearHover"
      @focusin="reveal($event.target as HTMLElement)"
    >
      <slot />
    </div>
  </NScrollbar>
</template>

<script setup lang="ts">
import { useScrollbarViewport } from '@renderer-shared/composables/useScrollbarViewport'
import {
  useEventListener,
  usePreferredReducedMotion,
  useResizeObserver,
  useScroll
} from '@vueuse/core'
import { NScrollbar } from 'naive-ui'
import { useTemplateRef, watch } from 'vue'

const { selectedId } = defineProps<{ compact?: boolean; selectedId?: number }>()

const viewport = useScrollbarViewport('scrollbar')
const row = useTemplateRef('row')
const reducedMotion = usePreferredReducedMotion()
const { arrivedState, measure } = useScroll(viewport)

const reveal = (option?: HTMLElement | null) => {
  const options = {
    container: 'nearest',
    inline: 'nearest',
    block: 'nearest',
    behavior: reducedMotion.value === 'reduce' ? 'instant' : 'smooth'
  } as const

  option?.scrollIntoView(options)
}

let hovered: HTMLButtonElement | null = null

const clearHover = () => {
  hovered = null
}

const handlePointerMove = (event: PointerEvent) => {
  const option = (event.target as Element).closest('button')
  if (hovered !== option) {
    hovered = option
    reveal(option)
  }
}

let target: number | undefined

const resetWheel = () => {
  target = undefined
}

const handleWheel = (event: WheelEvent) => {
  const el = viewport.value
  if (!el || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
    resetWheel()
    return
  }

  const { scrollLeft, scrollWidth, clientWidth } = el
  const max = scrollWidth - clientWidth
  const delta = event.deltaY

  if (!delta || (delta < 0 ? scrollLeft <= 0 : scrollLeft >= max - 1)) {
    resetWheel()
    return
  }

  event.preventDefault()

  let unit = 1
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    unit = 16
  } else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    unit = clientWidth
  }

  const from =
    target !== undefined && Math.sign(target - scrollLeft) === Math.sign(delta)
      ? target
      : scrollLeft
  target = Math.max(0, Math.min(max, from + delta * unit))

  const smooth = reducedMotion.value !== 'reduce' && (unit !== 1 || Math.abs(delta) >= 32)
  el.scrollTo({ left: target, behavior: smooth ? 'smooth' : 'instant' })
}

useEventListener(viewport, 'scrollend', resetWheel)
useResizeObserver([viewport, row], measure)

watch([row, () => selectedId], () => reveal(row.value?.querySelector('[aria-pressed="true"]')), {
  flush: 'post'
})
</script>

<style>
.skin-scroll-row {
  --edge-fade: 16px;
  --left-alpha: 1;
  --right-alpha: 1;
}

.skin-scroll-row.fade-left {
  --left-alpha: 0;
}

.skin-scroll-row.fade-right {
  --right-alpha: 0;
}

.skin-scroll-row .n-scrollbar-container {
  scroll-padding-inline: var(--edge-fade);
  mask-image: linear-gradient(
    to right,
    rgb(0 0 0 / var(--left-alpha)),
    black var(--edge-fade),
    black calc(100% - var(--edge-fade)),
    rgb(0 0 0 / var(--right-alpha))
  );
}
</style>
