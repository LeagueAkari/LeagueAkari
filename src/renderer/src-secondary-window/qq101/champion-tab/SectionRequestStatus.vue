<template>
  <div
    v-if="status === 'loading' || status === 'idle'"
    class="flex flex-col gap-1 p-3"
    role="status"
    aria-busy="true"
    :aria-label="t('qq101.details.loadingSection')"
  >
    <NSkeleton v-if="chapter === 'trend' || chapter === 'durations'" :height="208" :sharp="false" />
    <div v-else-if="chapter === 'skillOrder'" class="flex flex-col gap-8">
      <div v-for="plan in 2" :key="plan" class="flex flex-col gap-2">
        <NSkeleton width="30%" :height="24" :sharp="false" />
        <NSkeleton class="max-w-md" :height="118" :sharp="false" />
      </div>
    </div>
    <template v-else>
      <div
        v-for="row in rows"
        :key="row"
        class="flex items-center gap-2"
        :class="chapter === 'runes' ? 'h-14' : 'h-8'"
      >
        <NSkeleton :width="28" :height="28" :sharp="false" />
        <NSkeleton width="30%" :height="12" :sharp="false" />
        <NSkeleton class="ml-auto" width="12%" :height="12" :sharp="false" />
        <NSkeleton width="9%" :height="12" :sharp="false" />
      </div>
    </template>
  </div>
  <SectionPlaceholder
    v-else
    :class="{ 'items-center text-center': status === 'error' }"
    :description="t(status === 'error' ? 'qq101.details.sectionFailed' : 'qq101.empty')"
  >
    <template v-if="status === 'error' || status === 'empty'" #actions>
      <NButton size="tiny" secondary @click="emit('retry')">{{ t('qq101.retry') }}</NButton>
    </template>
  </SectionPlaceholder>
</template>

<script setup lang="ts">
import type { Qq101Section } from '@secondary-window/shards/champion-data/qq101/types'
import { useTranslation } from 'i18next-vue'
import { NButton, NSkeleton } from 'naive-ui'
import { computed } from 'vue'

import SectionPlaceholder from './SectionPlaceholder.vue'

const { chapter, status } = defineProps<{
  chapter?: string
  status: Qq101Section<unknown>['status']
}>()
const emit = defineEmits<{ retry: [] }>()

const { t } = useTranslation()
const rows = computed(() => {
  switch (chapter) {
    case 'positions':
      return 1
    case 'runes':
      return 2
    case 'boots':
    case 'items':
      return 3
    case 'summonerSpells':
      return 4
    default:
      return 5
  }
})
</script>
