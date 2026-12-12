<template>
  <span class="inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums">
    <NIcon :component="icon" :size="14" class="self-center" aria-hidden="true" />
    <span><slot /></span>
  </span>
</template>

<script setup lang="ts">
import { TimerOutline } from '@vicons/ionicons5'
import { NIcon } from 'naive-ui'
import type { Component } from 'vue'

const { icon = TimerOutline } = defineProps<{ icon?: Component }>()
</script>
