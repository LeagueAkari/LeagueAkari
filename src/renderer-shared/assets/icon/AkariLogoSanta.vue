<template>
  <div class="relative">
    <AkariLogo class="block size-full" />

    <!-- santa hat -->
    <img :src="santaHat" alt="santa hat" class="absolute -top-2 -right-8 size-[66%]" />
  </div>
</template>

<script setup lang="ts">
import santaHat from '../santa-hat.png'
import AkariLogo from './AkariLogo.vue'
</script>
