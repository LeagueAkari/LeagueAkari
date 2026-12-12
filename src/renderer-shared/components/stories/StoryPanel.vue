<template>
  <section
    class="border-la-line/10 bg-la-card/55 dark:bg-la-tint/4 box-border w-full min-w-0 rounded-lg border p-4 shadow-sm shadow-black/5 dark:shadow-black/20"
  >
    <div v-if="title || description" class="mb-3">
      <h2 v-if="title" class="text-la-fg/85 dark:text-la-fg/90 text-sm font-semibold">
        {{ title }}
      </h2>
      <p v-if="description" class="text-la-fg/55 mt-1 text-xs leading-relaxed">
        {{ description }}
      </p>
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title?: string
  description?: string
}>()
</script>
