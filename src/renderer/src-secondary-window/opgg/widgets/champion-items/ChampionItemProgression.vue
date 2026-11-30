<template>
  <ItemProgressionSection
    v-if="champion?.kind === 'ranked' || champion?.kind === 'flex'"
    section-id="builds"
    :title="t('opgg.itemProgression.title')"
    :single="champion.itemBuildsByOrder.single"
    :combined="champion.itemBuildsByOrder.combined"
    :combined-label="t('opgg.itemProgression.combined')"
    :footer="t('opgg.itemProgression.note')"
  >
    <template #actions>
      <ImportItemSetButton :action="importItemSet" :disabled="isLoading || isDataStale" />
    </template>
    <template #metrics="{ item }"><RecommendationStats :record="item" /></template>
  </ItemProgressionSection>
</template>

<script setup lang="ts">
import ItemProgressionSection from '@secondary-window/components/champion-statistics/ItemProgressionSection.vue'
import { useTranslation } from 'i18next-vue'

import { useOpggPage } from '../../context'
import RecommendationStats from '../RecommendationStats.vue'
import ImportItemSetButton from '@secondary-window/components/champion-statistics/ImportItemSetButton.vue'

const { champion, importItemSet, isLoading, isDataStale } = useOpggPage()
const { t } = useTranslation()
</script>
