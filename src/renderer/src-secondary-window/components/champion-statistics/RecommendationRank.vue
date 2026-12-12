<template>
  <div class="text-la-fg/60 min-w-4 shrink-0 text-[10px]">#{{ rank }}</div>
</template>
<script setup lang="ts">
defineProps<{ rank: number | null }>()
</script>
