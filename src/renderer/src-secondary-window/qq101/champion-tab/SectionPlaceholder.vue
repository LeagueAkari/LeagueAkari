<template>
  <div role="status" class="flex min-h-24 flex-col justify-center gap-3 px-3 py-4">
    <div class="text-la-fg/55 flex items-center gap-2 text-xs leading-5">
      <span>{{ description }}</span>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
<script setup lang="ts">
defineProps<{ description: string }>()
</script>
