<template>
  <div class="flex shrink-0 items-center gap-2">
    <FilterButton
      :size="size"
      :label="t('playerTabs.matchHistory.filters.pageFilter')"
      :active="active"
      :disabled="disabled"
      @click="$emit('openFilter')"
    />

    <NButton
      v-if="active"
      :size="size"
      tertiary
      type="warning"
      :disabled="disabled"
      @click="$emit('clearFilters')"
    >
      {{
        size === 'tiny'
          ? t('playerTabs.matchHistory.sidebar.clear')
          : t('playerTabs.profile.clearFilters')
      }}
    </NButton>
  </div>
</template>

<script setup lang="ts">
import { useTranslation } from 'i18next-vue'
import { NButton } from 'naive-ui'

import FilterButton from './FilterButton.vue'

const { size = 'small' } = defineProps<{
  size?: 'tiny' | 'small'
  active: boolean
  disabled: boolean
}>()

defineEmits<{
  openFilter: []
  clearFilters: []
}>()

const { t } = useTranslation()
</script>
