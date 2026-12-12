<template>
  <ItemProgressionSection
    section-id="item-progression"
    :title="t('qq101.details.build')"
    :single="
      slots
        ? [
            { order: 4, builds: slots.fourth },
            { order: 5, builds: slots.fifth },
            { order: 6, builds: slots.sixth }
          ]
        : []
    "
    :combined="slots ? [{ builds: slots.core }] : []"
    :combined-label="t('qq101.details.core')"
  >
    <template #actions><slot name="actions" /></template>
    <template #placeholder><slot name="placeholder" /></template>
    <template #metrics="{ item }">
      <StatisticValue :label="t('qq101.details.pickRate')">
        {{ percent(item.pickRate) }}
        <template #caption>{{ t('qq101.details.pickRate') }}</template>
      </StatisticValue>
      <StatisticValue :label="t('qq101.details.winRate')" :color="getWinRateColor(item.winRate)">
        {{ percent(item.winRate) }}
      </StatisticValue>
    </template>
  </ItemProgressionSection>
</template>

<script setup lang="ts">
import ItemProgressionSection from '@secondary-window/components/champion-statistics/ItemProgressionSection.vue'
import StatisticValue from '@secondary-window/components/champion-statistics/StatisticValue.vue'
import { useWinRateTheme } from '@secondary-window/components/champion-statistics/theme'
import type { Qq101AkariData } from '@shared/data-adapter/qq101/protocol'
import { useTranslation } from 'i18next-vue'

defineProps<{ slots?: Qq101AkariData<'build'>['slots'] }>()

const { t } = useTranslation()
const { getWinRateColor } = useWinRateTheme()

const percent = (rate: number | null) => (rate === null ? '—' : `${(rate * 100).toFixed(2)}%`)
</script>
