<template>
  <span
    v-if="iconsOnly"
    class="inline-flex min-h-4 flex-wrap items-center gap-1 text-xs opacity-65"
  >
    <NTooltip v-for="position in positions" :key="position.value" :keep-alive-on-hover="false">
      <template #trigger>
        <PositionIcon :position="position.value" :aria-label="position.label" />
      </template>
      {{ position.label }}
    </NTooltip>
  </span>
  <span
    v-else
    class="inline-flex min-h-4 min-w-0 items-center gap-1 overflow-hidden text-[10px] opacity-45"
  >
    <template v-for="(position, index) in positions" :key="position.value">
      <span v-if="index" aria-hidden="true">/</span>
      <span class="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap">
        <PositionIcon :position="position.value" class="shrink-0 text-[1em]" />
        <span>{{ position.label }}</span>
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
import PositionIcon from '@renderer-shared/components/icons/position-icons/PositionIcon.vue'
import { NTooltip } from 'naive-ui'

defineProps<{
  positions: { value: string; label: string }[]
  iconsOnly?: boolean
}>()
</script>
