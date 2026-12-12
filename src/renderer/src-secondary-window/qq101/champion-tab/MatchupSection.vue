<template>
  <SettingsSection section-id="matchups" :title="t('qq101.details.matchups')">
    <template v-if="!$slots.placeholder" #headerSuffix>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <NRadioGroup
          :value="activeTable.title"
          size="small"
          :aria-label="t('qq101.details.matchups')"
          @update:value="preferred = $event"
        >
          <NFlex :size="12" class="justify-end">
            <NRadio
              v-for="table in tables"
              :key="table.title"
              :value="table.title"
              :disabled="!table.rows.length"
            >
              {{ t(`qq101.details.${table.title}`) }}
            </NRadio>
          </NFlex>
        </NRadioGroup>
        <ExpandButton v-if="activeTable.rows.length > 5" v-model:expanded="expanded" />
      </div>
    </template>

    <slot v-if="$slots.placeholder" name="placeholder" />
    <RecommendationList
      v-else-if="activeTable.rows.length"
      :section="activeTable"
      :rows="expanded ? activeTable.rows : activeTable.rows.slice(0, 5)"
      @champion="emit('champion', $event)"
    />
    <SectionPlaceholder v-else :description="t('qq101.empty')" />
  </SettingsSection>
</template>

<script setup lang="ts">
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import ExpandButton from '@secondary-window/components/champion-statistics/ExpandButton.vue'
import { useTranslation } from 'i18next-vue'
import { NFlex, NRadio, NRadioGroup } from 'naive-ui'
import { computed, ref } from 'vue'

import RecommendationList from './RecommendationList.vue'
import SectionPlaceholder from './SectionPlaceholder.vue'
import type { DetailTable } from './presentation'

const { tables } = defineProps<{ tables: DetailTable[] }>()
const emit = defineEmits<{ champion: [id: number] }>()

const { t } = useTranslation()
const preferred = ref('unfavorable')
const expanded = ref(false)

const activeTable = computed(() => {
  const available = tables.filter((table) => table.rows.length)

  return available.find((table) => table.title === preferred.value) ?? available[0] ?? tables[0]
})
</script>
