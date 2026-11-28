<template>
  <SettingsSection
    v-if="augments && Object.keys(augments).length"
    section-id="augments"
    :title="t('opgg.champion.augments')"
  >
    <template #headerSuffix>
      <NFlex :size="12" align="center" class="justify-end">
        <NRadioGroup v-model:value="augmentRarity" size="small">
          <NFlex :size="12" class="justify-end">
            <AugmentRarityRadio v-if="augments[1]" rarity="kSilver" :value="1">
              {{ t('opgg.champion.augmentSilver') }}
            </AugmentRarityRadio>
            <AugmentRarityRadio v-if="augments[4]" rarity="kGold" :value="4">
              {{ t('opgg.champion.augmentGold') }}
            </AugmentRarityRadio>
            <AugmentRarityRadio v-if="augments[8]" rarity="kPrismatic" :value="8">
              {{ t('opgg.champion.augmentPrism') }}
            </AugmentRarityRadio>
          </NFlex>
        </NRadioGroup>
        <ExpandButton v-if="selectedAugments.length > 4" v-model:expanded="isAugmentsExpanded" />
      </NFlex>
    </template>

    <div class="p-3">
      <RecommendationRow
        v-for="(a, i) of selectedAugments.slice(0, isAugmentsExpanded ? Infinity : 4)"
        :key="a.augmentId"
        :rank="i + 1"
      >
        <AugmentLabel :augment-id="a.augmentId" />

        <template #metrics>
          <RecommendationStats :record="a" />
        </template>
      </RecommendationRow>
    </div>
  </SettingsSection>
</template>

<script setup lang="ts">
import AugmentLabel from '@secondary-window/components/champion-statistics/AugmentLabel.vue'
import RecommendationRow from '@secondary-window/components/champion-statistics/RecommendationRow.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { useTranslation } from 'i18next-vue'
import { NFlex, NRadioGroup } from 'naive-ui'
import AugmentRarityRadio from '@secondary-window/components/champion-statistics/AugmentRarityRadio.vue'
import { computed, ref, watchEffect } from 'vue'

import { useOpggPage } from '../context'
import ExpandButton from '@secondary-window/components/champion-statistics/ExpandButton.vue'
import RecommendationStats from './RecommendationStats.vue'

const { champion } = useOpggPage()
const { t } = useTranslation()

const augmentRarity = ref<1 | 4 | 8>()

const augments = computed(() =>
  champion.value?.kind === 'arena' ? champion.value.augmentGroups : null
)

const selectedAugments = computed(() => {
  const groups = augments.value
  const rarity = augmentRarity.value

  if (!groups || !rarity) {
    return []
  }

  return groups[rarity]?.augments ?? []
})

watchEffect(() => {
  if (!augments.value) {
    augmentRarity.value = undefined

    return
  }

  if (augments.value[1]) {
    augmentRarity.value = 1
  } else if (augments.value[4]) {
    augmentRarity.value = 4
  } else if (augments.value[8]) {
    augmentRarity.value = 8
  } else {
    augmentRarity.value = undefined
  }
})

const isAugmentsExpanded = ref(false)

watchEffect(() => {
  if (!champion.value) {
    isAugmentsExpanded.value = false
  }
})
</script>
