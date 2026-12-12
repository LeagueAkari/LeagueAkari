<template>
  <span
    ref="viewport"
    class="marquee-text"
    :class="{ 'has-overflow': overflows }"
    :data-playing="playing"
    :style="{ '--marquee-lap': `${(textWidth + gap) / 32}s`, '--marquee-gap': `${gap}px` }"
  >
    <span ref="track" class="track">
      <slot />
      <span v-if="overflows" class="repeat" aria-hidden="true" inert><slot /></span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { computed, ref, useTemplateRef } from 'vue'

const { playing = undefined } = defineProps<{
  playing?: boolean
}>()

const gap = 24
const viewport = useTemplateRef('viewport')
const track = useTemplateRef('track')

const viewportWidth = ref(0)
const textWidth = ref(0)
const overflows = computed(() => textWidth.value > viewportWidth.value)

useResizeObserver([viewport, track], (entries) => {
  for (const entry of entries) {
    if (entry.target === viewport.value) {
      viewportWidth.value = entry.contentRect.width
    } else {
      textWidth.value = entry.contentRect.width
    }
  }
})
</script>

<style scoped>
.marquee-text {
  display: block;
  min-width: 0;
  overflow: clip;
  white-space: nowrap;
}

.has-overflow {
  mask-image: linear-gradient(to right, black calc(100% - 16px), transparent);
  mask-size: max(100%, 16px) 100%;
  mask-repeat: no-repeat;
}

.track {
  position: relative;
  display: block;
  width: max-content;
}

.repeat {
  display: none;
  position: absolute;
  inset: 0 auto auto calc(100% + var(--marquee-gap));
  width: max-content;
}

.has-overflow:is([data-playing='true'], :not([data-playing]):hover) {
  @media (prefers-reduced-motion: no-preference) {
    .track {
      animation: marquee var(--marquee-lap) linear infinite;
    }

    .repeat {
      display: block;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    overflow-x: auto;
    scrollbar-width: none;
    mask-image: none;
  }
}

@keyframes marquee {
  to {
    transform: translateX(calc(-100% - var(--marquee-gap)));
  }
}
</style>
