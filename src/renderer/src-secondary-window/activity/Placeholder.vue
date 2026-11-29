<template>
  <div class="box-border flex h-full flex-col items-center justify-center pb-4">
    <NIcon class="relative -left-2 mb-4 text-[80px] text-black/20 dark:text-white/20">
      <AkariLogo />
    </NIcon>
    <span v-if="idle" class="mt-2 text-sm font-normal text-gray-500 dark:text-gray-400">{{
      t('activity.placeholder.idle')
    }}</span>
  </div>
</template>

<script setup lang="ts">
import AkariLogo from '@renderer-shared/assets/icon/AkariLogo.vue'
import { useTranslation } from 'i18next-vue'
import { NIcon } from 'naive-ui'

defineProps<{ idle: boolean }>()

const { t } = useTranslation()
</script>
