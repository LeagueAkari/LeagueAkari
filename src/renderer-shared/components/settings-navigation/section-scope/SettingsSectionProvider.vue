<template>
  <slot v-bind="scope" />
</template>

<script setup lang="ts">
import { provideSettingsSectionScope } from './context'

const { viewport } = defineProps<{ viewport?: HTMLElement | null }>()

const scope = provideSettingsSectionScope(() => viewport)
</script>
