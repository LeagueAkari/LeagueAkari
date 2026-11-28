<template>
  <NRadio :value="value ?? rarity">
    <span :data-rarity="rarity"><slot /></span>
  </NRadio>
</template>

<script setup lang="ts">
import { NRadio } from 'naive-ui'

defineProps<{
  rarity: 'all' | 'kSilver' | 'kGold' | 'kPrismatic'
  value?: number
}>()
</script>

<style scoped>
@reference '@renderer-shared/assets/css/tailwind.css';

[data-rarity='kSilver'] {
  @apply text-slate-600 dark:text-slate-300;
}

[data-rarity='kGold'] {
  @apply text-amber-700 dark:text-amber-300;
}

[data-rarity='kPrismatic'] {
  display: inline-block;
  background-image: linear-gradient(110deg, #087f8c, #4963b8 35%, #ad469a 68%, #996a0d);
  background-clip: text;
  color: transparent;

  [data-theme='dark'] & {
    background-image: linear-gradient(110deg, #91e4dc, #aaafff 35%, #f0a6d3 68%, #ecd698);
  }
}
</style>
