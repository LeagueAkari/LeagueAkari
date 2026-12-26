<template>
  <div class="h-full w-full">
    <NScrollbar class="relative h-full max-w-full">
      <div class="mx-auto max-w-200 px-6 pt-4 pb-6">
        <GameflowInProcess />
      </div>
    </NScrollbar>
  </div>
</template>

<script setup lang="ts">
import { NScrollbar } from 'naive-ui'

import GameflowInProcess from './GameflowInProcess.vue'
</script>
