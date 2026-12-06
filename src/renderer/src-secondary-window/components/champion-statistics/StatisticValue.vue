<template>
  <div
    class="flex items-center text-xs tabular-nums"
    :class="inline ? 'gap-1 whitespace-nowrap' : 'min-w-19 flex-col text-center'"
  >
    <span v-if="inline && label" class="text-la-fg/65">{{ label }}</span>
    <span class="text-la-fg/90 font-bold" :style="color ? { color } : undefined"><slot /></span>
    <span v-if="inline && $slots.caption" class="text-la-fg/30" aria-hidden="true">·</span>
    <span v-if="$slots.caption" class="text-la-fg/65"><slot name="caption" /></span>
  </div>
</template>
<script setup lang="ts">
defineProps<{ color?: string; inline?: boolean; label?: string }>()
</script>
