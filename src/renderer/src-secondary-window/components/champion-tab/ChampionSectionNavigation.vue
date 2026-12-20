<template>
  <nav
    v-if="sections.length > 1"
    class="flex shrink-0 flex-wrap gap-px"
    :class="{ 'border-la-line/10 border-b py-0.5': !compact }"
    :aria-label="t('secondaryWindow.sectionNavigation')"
  >
    <NTooltip
      v-for="{ id, icon, title } in sections"
      :key="id"
      placement="bottom"
      :delay="0"
      :duration="0"
      :animated="false"
      :keep-alive-on-hover="false"
    >
      <template #trigger>
        <button
          type="button"
          class="chapter-icon"
          :class="[compact ? 'h-7' : 'h-8', { 'is-visible': visibleSections[id] }]"
          :aria-label="title"
          @click="scrollToSection(id)"
        >
          <NIcon :component="icon" :size="17" />
        </button>
      </template>
      <span class="flex items-center gap-2">
        <NIcon :component="icon" :size="17" />
        {{ title }}
      </span>
    </NTooltip>
  </nav>
</template>

<script setup lang="ts">
import { useSettingsSectionScope } from '@renderer-shared/components/settings-navigation/section-scope'
import type { ChampionDataSourceId } from '@shared/types/champion-data'
import {
  ArrowsCross,
  Award,
  Backpack,
  Bolt,
  Box,
  Clock,
  Diamond,
  Hexagon,
  LayoutGrid,
  ListNumbers,
  Map2,
  Route,
  Scale,
  Shoe,
  Stack,
  TrendingUp,
  Users
} from '@vicons/tabler'
import { useTranslation } from 'i18next-vue'
import { NIcon, NTooltip } from 'naive-ui'
import { type Component, computed } from 'vue'

const { source, compact } = defineProps<{ source: ChampionDataSourceId; compact?: boolean }>()

const chapters: Record<
  ChampionDataSourceId,
  Record<string, { icon: Component; titleKey: string }>
> = {
  opgg: {
    balance: { icon: Scale, titleKey: 'opgg.champion.balance.title' },
    matchups: { icon: ArrowsCross, titleKey: 'opgg.champion.matchups' },
    augments: { icon: Hexagon, titleKey: 'opgg.champion.augments' },
    'summoner-spells': { icon: Bolt, titleKey: 'opgg.champion.spells' },
    runes: { icon: Diamond, titleKey: 'opgg.champion.runes' },
    synergies: { icon: Users, titleKey: 'opgg.champion.synergies' },
    'skill-order': { icon: ListNumbers, titleKey: 'opgg.champion.abilityBuild' },
    starting: { icon: Backpack, titleKey: 'opgg.champion.starterItemText' },
    boots: { icon: Shoe, titleKey: 'opgg.champion.boots' },
    core: { icon: Box, titleKey: 'opgg.champion.coreItemText' },
    prism: { icon: Diamond, titleKey: 'opgg.champion.prismItemText' },
    items: { icon: LayoutGrid, titleKey: 'opgg.champion.itemText' },
    builds: { icon: Stack, titleKey: 'opgg.itemProgression.title' }
  },
  qq101: {
    positions: { icon: Map2, titleKey: 'qq101.details.positions' },
    runes: { icon: Diamond, titleKey: 'qq101.details.runes' },
    'summoner-spells': { icon: Bolt, titleKey: 'qq101.details.summonerSpells' },
    'skill-order': { icon: ListNumbers, titleKey: 'qq101.details.skillOrder' },
    matchups: { icon: ArrowsCross, titleKey: 'qq101.details.matchups' },
    synergies: { icon: Users, titleKey: 'qq101.details.synergies' },
    trend: { icon: TrendingUp, titleKey: 'qq101.details.trend' },
    'tier-stats': { icon: Award, titleKey: 'qq101.details.tierStats' },
    durations: { icon: Clock, titleKey: 'qq101.details.durations' },
    jungle: { icon: Route, titleKey: 'qq101.details.jungle' },
    augments: { icon: Hexagon, titleKey: 'qq101.details.augments' },
    starting: { icon: Backpack, titleKey: 'qq101.details.starting' },
    boots: { icon: Shoe, titleKey: 'qq101.details.boots' },
    core: { icon: Box, titleKey: 'qq101.details.core' },
    'item-progression': { icon: Stack, titleKey: 'qq101.details.build' },
    items: { icon: LayoutGrid, titleKey: 'qq101.details.items' },
    weapons: { icon: Box, titleKey: 'qq101.details.weapons' },
    heroes: { icon: Users, titleKey: 'qq101.details.heroes' },
    relations: { icon: ArrowsCross, titleKey: 'qq101.details.relations' },
    timing: { icon: Clock, titleKey: 'qq101.details.timing' },
    relatives: { icon: Hexagon, titleKey: 'qq101.details.relatives' },
    confront: { icon: ArrowsCross, titleKey: 'qq101.details.confront' }
  }
}

const { t } = useTranslation()
const { sectionIds, visibleSections, scrollToSection } = useSettingsSectionScope()

const sections = computed(() =>
  sectionIds.value.map((id) => {
    const { icon, titleKey } = chapters[source][id]
    return { id, icon, title: t(titleKey) }
  })
)
</script>

<style scoped>
@reference '@renderer-shared/assets/css/tailwind.css';

.chapter-icon {
  font: inherit;
  @apply text-la-text relative inline-flex w-8 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 transition-colors duration-150 motion-reduce:transition-none;
}

.chapter-icon:is(:hover, :focus-visible, .is-visible) {
  @apply text-la-accent;
}

.chapter-icon:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: -1px;
}

.chapter-icon::after {
  content: '';
  @apply pointer-events-none absolute inset-x-2.5 bottom-0 h-0.5 rounded-full bg-current opacity-0 transition-opacity duration-150 motion-reduce:transition-none;
}

.chapter-icon:is(:hover, :focus-visible, .is-visible)::after {
  opacity: 1;
}
</style>
