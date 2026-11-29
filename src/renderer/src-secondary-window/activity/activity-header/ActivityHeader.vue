<template>
  <header
    class="@container mx-3 flex min-h-20 shrink-0 items-center gap-3 border-b border-black/10 px-1 dark:border-white/10"
  >
    <div class="flex size-12 shrink-0 items-center justify-center">
      <LcuImage
        v-if="mapIcon"
        :src="mapIcon"
        alt=""
        class="size-11 bg-transparent! object-contain"
      />
      <NIcon v-else :size="24" class="opacity-50" aria-hidden="true"><MapOutline /></NIcon>
    </div>

    <div class="min-w-0 flex-1">
      <h2 class="m-0 text-xl leading-tight font-semibold">
        <MarqueeText>{{ modeName || phaseName }}</MarqueeText>
      </h2>
      <div
        v-if="modeName || mapName"
        class="mt-1 flex min-w-0 items-center gap-1.5 text-xs opacity-70"
      >
        <span v-if="modeName" class="shrink-0 whitespace-nowrap">{{ phaseName }}</span>
        <span v-if="modeName && mapName" aria-hidden="true">·</span>
        <MarqueeText v-if="mapName">{{ mapName }}</MarqueeText>
      </div>
    </div>

    <slot />
  </header>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import MarqueeText from '@renderer-shared/components/MarqueeText.vue'
import MapOutline from '@vicons/ionicons5/es/MapOutline'
import { NIcon } from 'naive-ui'

defineProps<{
  modeName?: string
  phaseName: string
  mapName?: string
  mapIcon?: string
}>()
</script>
