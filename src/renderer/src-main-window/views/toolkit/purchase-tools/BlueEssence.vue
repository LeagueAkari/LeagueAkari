<template>
  <span
    class="inline-flex shrink-0 items-center gap-1 align-baseline whitespace-nowrap tabular-nums"
  >
    <img :src="icon" alt="" class="size-[1.15em] shrink-0 brightness-70 dark:brightness-100" />
    <span
      v-if="amount !== undefined"
      class="self-baseline"
      :class="{ 'text-amber-700 dark:text-amber-300/85': warning }"
    >
      {{ amount.toLocaleString() }}
    </span>
  </span>
</template>

<script setup lang="ts">
import icon from './blue-essence.svg?url'

defineProps<{
  amount?: number
  warning?: boolean
}>()
</script>
