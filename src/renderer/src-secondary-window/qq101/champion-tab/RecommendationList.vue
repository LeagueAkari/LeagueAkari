<template>
  <div class="p-3" :class="{ 'grid grid-cols-2 gap-x-3': hasTwoColumns }">
    <component
      :is="section.title === 'skillOrder' ? SkillOrderDisplay : RecommendationRow"
      v-for="(row, index) in rows"
      :key="index"
      :rank="index + 1"
      v-bind="
        section.title === 'skillOrder'
          ? { priority: abilities(row, 0), order: abilities(row, 1) }
          : {}
      "
    >
      <template
        v-for="(cell, cellIndex) in section.title === 'skillOrder' ? [] : row"
        :key="cellIndex"
      >
        <div v-if="!isMetric(section.columns[cellIndex])" class="min-w-0">
          <template v-if="cell.kind === 'entities'">
            <NButton
              v-if="section.title === 'weapons'"
              text
              class="max-w-full text-xs!"
              @click="emit('open', 'item', cell.ids[0])"
            >
              <ItemBuildDisplay :item-ids="cell.ids" />
              <NEllipsis class="ml-1 min-w-0">
                {{ resources.items.display(cell.ids[0])?.name ?? `#${cell.ids[0]}` }}
              </NEllipsis>
            </NButton>
            <RecommendationSequence
              v-else-if="cell.entity === 'item' && mayhem"
              :items="cell.ids"
              ordered
            >
              <template #default="{ item: id }">
                <NButton
                  text
                  :aria-label="resources.items.display(id)?.name ?? String(id)"
                  @click="emit('open', 'item', id)"
                >
                  <ItemDisplay v-if="resources.items.display(id)" :item-id="id" :size="24" />
                  <span v-else class="text-xs">#{{ id }}</span>
                </NButton>
              </template>
            </RecommendationSequence>
            <ItemBuildDisplay v-else-if="cell.entity === 'item'" :item-ids="cell.ids" />
            <SummonerSpellsDisplay v-else-if="cell.entity === 'spell'" :spell-ids="cell.ids" />
            <PerkSelection v-else-if="cell.entity === 'perk'" :perk-ids="cell.ids" />
            <div v-else class="flex min-w-0 flex-wrap items-center gap-1">
              <template v-for="(id, idIndex) in cell.ids" :key="`${id}:${idIndex}`">
                <ChampionLink
                  v-if="cell.entity === 'champion'"
                  :champion-id="id"
                  @select="emit('champion', $event)"
                />
                <NButton v-else text class="min-w-0" @click="emit('open', 'augment', id)">
                  <AugmentLabel :augment-id="id" />
                </NButton>
              </template>
            </div>
          </template>
          <FilterLabel
            v-else-if="cell.kind === 'position'"
            :position="cell.value"
            :label="
              t(
                `qq101.positions.${cell.value === 'SUPPORT' ? 'utility' : cell.value.toLowerCase()}`
              )
            "
          />
          <FilterLabel
            v-else-if="cell.kind === 'tier'"
            icon="tier"
            :rank="tierIcons[cell.value]"
            :label="t(`qq101.tiers.${cell.value}`)"
          />
          <span v-else-if="cell.kind === 'stage'">{{
            t('qq101.details.stage', { stage: cell.value })
          }}</span>
          <span v-else-if="cell.kind === 'text'" class="leading-6">{{ cell.text || '—' }}</span>
        </div>
      </template>
      <template #metrics>
        <template v-for="(cell, cellIndex) in row" :key="cellIndex">
          <StatisticValue
            v-if="isMetric(section.columns[cellIndex]) && cell.kind === 'text'"
            :inline="section.title === 'skillOrder'"
            :label="t(`qq101.details.${section.columns[cellIndex]}`)"
            :color="metricStyle(section.columns[cellIndex], cell.text)?.color"
          >
            {{ cell.text || '—' }}
            <template
              v-if="section.title !== 'skillOrder' && section.columns[cellIndex] !== 'winRate'"
              #caption
              >{{ t(`qq101.details.${section.columns[cellIndex]}`) }}</template
            >
          </StatisticValue>
        </template>
      </template>
    </component>
  </div>
</template>

<script setup lang="ts">
import {
  useWinRateTheme,
  useTierTheme
} from '@secondary-window/components/champion-statistics/theme'
import { useTranslation } from 'i18next-vue'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import RecommendationSequence from '@secondary-window/components/champion-statistics/RecommendationSequence.vue'
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import { NButton, NEllipsis } from 'naive-ui'
import AugmentLabel from '@secondary-window/components/champion-statistics/AugmentLabel.vue'
import ChampionLink from '@secondary-window/components/champion-statistics/ChampionLink.vue'
import ItemBuildDisplay from '@secondary-window/components/champion-statistics/ItemBuildDisplay.vue'
import PerkSelection from '@secondary-window/components/champion-statistics/PerkSelection.vue'
import SummonerSpellsDisplay from '@secondary-window/components/champion-statistics/SummonerSpellsDisplay.vue'
import StatisticValue from '@secondary-window/components/champion-statistics/StatisticValue.vue'
import RecommendationRow from '@secondary-window/components/champion-statistics/RecommendationRow.vue'
import SkillOrderDisplay from '@secondary-window/components/champion-statistics/SkillOrderDisplay.vue'
import type { DetailCell, DetailTable } from './presentation'
import FilterLabel from '@secondary-window/components/query-filter/FilterLabel.vue'
import { tierIcons } from '../filters/tiers'
import { computed } from 'vue'

const { section } = defineProps<{ mayhem?: boolean; section: DetailTable; rows: DetailCell[][] }>()

const emit = defineEmits<{ open: [kind: 'augment' | 'item', id: number]; champion: [id: number] }>()

const resources = useAkariResourceProvider()
const { t } = useTranslation()
const { getWinRateColor } = useWinRateTheme()
const { getTierColors } = useTierTheme()

const hasTwoColumns = computed(() => ['boots', 'items'].includes(section.title))

const abilities = (row: DetailCell[], index: number) => {
  const cell = row[index]

  return cell?.kind === 'abilities' ? cell.values : []
}

const isMetric = (key: string) =>
  [
    'lift',
    'pickRate',
    'winRate',
    'banRate',
    'games',
    'rank',
    'grade',
    'share',
    'matchupRate'
  ].includes(key)

const metricStyle = (key: string, value: string) => {
  if (key === 'winRate') {
    return { color: getWinRateColor(value === '—' ? null : Number.parseFloat(value) / 100) }
  }

  if (key === 'grade') {
    return { color: getTierColors(['S', 'A', 'B', 'C', 'D', 'E', 'F'].indexOf(value)).color }
  }

  return undefined
}
</script>
