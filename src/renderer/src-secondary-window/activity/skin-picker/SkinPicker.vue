<template>
  <SettingsSection ref="section" :title="championName">
    <template #headerSuffix>
      <div class="flex items-center gap-2 text-xs text-black/60 dark:text-white/60">
        <NSpin v-if="applying" :size="12" />
        {{ t('activity.skinSelection.skins', { count: skins.length }) }}
      </div>
    </template>

    <SkinScrollRow :selected-id="selectedId" @wheel.exact="openSkinId = null">
      <SkinPickerItem
        v-for="skin in skins"
        :key="skin.id"
        :skin="skin"
        :selected-id="selectedId"
        :disabled="applying || disabled"
        :max-width="width"
        :open="openSkinId === skin.id"
        @update:open="setOpen(skin.id, $event)"
        @select="emit('select', $event)"
      />
    </SkinScrollRow>
  </SettingsSection>
</template>

<script setup lang="ts">
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { useElementSize } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import { NSpin } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

import SkinPickerItem from './SkinPickerItem.vue'
import SkinScrollRow from './SkinScrollRow.vue'
import type { SkinOption } from './types'

defineProps<{
  championName: string
  skins: SkinOption[]
  selectedId?: number
  applying?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{ select: [id: number] }>()

const { t } = useTranslation()
const section = useTemplateRef('section')
const { width } = useElementSize(() => section.value?.getElement())
const openSkinId = ref<number | null>(null)

const setOpen = (id: number, open: boolean) => {
  if (open) {
    openSkinId.value = id
  } else if (openSkinId.value === id) {
    openSkinId.value = null
  }
}
</script>
