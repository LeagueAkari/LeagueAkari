<template>
  <NTooltip
    :disabled="!text"
    :delay="0"
    :duration="0"
    :animated="false"
    :keep-alive-on-hover="false"
  >
    <template #trigger><slot /></template>
    {{ text }}
  </NTooltip>
</template>

<script setup lang="ts">
import { NTooltip } from 'naive-ui'

defineProps<{ text?: string }>()
</script>
