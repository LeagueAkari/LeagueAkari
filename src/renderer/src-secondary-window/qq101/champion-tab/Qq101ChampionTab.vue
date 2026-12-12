<template>
  <div class="flex min-h-0 flex-1 flex-col gap-1 px-2 pt-1 pb-2">
    <div class="query-filter-row">
      <Qq101ModeSelect
        :disabled="readOnly"
        :value="view.mode"
        :modes="['ranked', 'aram_mayhem']"
        :loading="modeChange.status === 'loading'"
        @update:value="changeMode($event)"
      />
      <template v-if="view.mode === 'ranked'">
        <Qq101TierSelect
          :disabled="readOnly"
          :value="view.tier"
          @update:value="changePreferences({ tier: $event })"
        />
        <Qq101PositionSelect
          :value="view.position"
          :positions="positions"
          :disabled="readOnly || positions.length === 0"
          :loading="view.sections.positions.status === 'loading'"
          :placeholder="t('qq101.position')"
          @update:value="changePosition($event)"
        />
        <Qq101PatchSelect
          class="version-filter"
          :disabled="readOnly"
          :value="view.patch"
          :patches="patches"
          @update:value="changePreferences({ patch: $event })"
        />
      </template>
    </div>
    <SettingsSectionProvider :viewport="viewport">
      <ChampionSectionNavigation source="qq101" />
      <NScrollbar ref="scrollbar" class="min-h-0 flex-1" content-class="flex min-h-full flex-col">
        <ChampionTabFrame :champion-id="view.championId" content-class="gap-3">
          <ChampionTabHeader
            v-if="!positionGate"
            :champion-id="view.championId"
            :tier="
              summary && 'strengthTier' in summary && summary.strengthTier
                ? Number(summary.strengthTier.slice(1))
                : null
            "
            :position="
              view.mode === 'ranked' && view.position
                ? {
                    value: view.position,
                    label: t(
                      `qq101.positions.${view.position === 'SUPPORT' ? 'utility' : view.position.toLowerCase()}`
                    )
                  }
                : null
            "
          >
            <template v-if="summary">
              <ChampionTabHeaderStat
                :label="t('qq101.details.winRate')"
                :color="getWinRateColor(summary.winRate)"
                >{{ percent(summary.winRate) }}</ChampionTabHeaderStat
              >
              <ChampionTabHeaderStat :label="t('qq101.columns.pickRate')">{{
                percent(summary.pickRate)
              }}</ChampionTabHeaderStat>
              <ChampionTabHeaderStat
                v-if="'banRate' in summary"
                :label="t('qq101.columns.banRate')"
                >{{ percent(summary.banRate) }}</ChampionTabHeaderStat
              >
            </template>
          </ChampionTabHeader>
          <SectionRequestStatus
            v-if="view.mode === 'aram_mayhem' && view.summary.status === 'error'"
            status="error"
            @retry="retry('summary')"
          />
          <SectionRequestStatus
            v-if="modeChange.status === 'error'"
            status="error"
            @retry="changeMode('ranked')"
          />
          <ChampionTabPlaceholder
            v-if="positionGate"
            :champion-id="view.championId"
            :loading="positionGate === 'loading'"
            :description="
              t(
                positionGate === 'loading'
                  ? 'qq101.details.loadingHero'
                  : positionGate === 'error'
                    ? 'qq101.details.sectionFailed'
                    : 'qq101.details.noPositions'
              )
            "
          >
            <template v-if="positionGate !== 'loading'" #actions>
              <NButton
                v-if="positionGate === 'empty' && previousPatch && !readOnly"
                size="tiny"
                secondary
                @click="changePreferences({ patch: previousPatch })"
                >{{ t('qq101.details.tryPatch', { patch: previousPatch }) }}</NButton
              >
              <NButton size="tiny" quaternary @click="retry('positions')">{{
                t('qq101.retry')
              }}</NButton>
            </template>
          </ChampionTabPlaceholder>
          <div v-else class="flex flex-col gap-3">
            <template v-for="panel in panels" :key="panel.key">
              <SettingsSection
                v-if="panel.key === 'runes' && view.mode === 'ranked'"
                section-id="runes"
                :title="t('qq101.details.runes')"
              >
                <template #headerSuffix
                  ><ExpandButton
                    v-if="
                      view.sections.runes.status === 'ready' &&
                      view.sections.runes.data.pages.length > 2
                    "
                    v-model:expanded="expandedRunes"
                /></template>
                <SectionRequestStatus
                  v-if="panel.state.status !== 'ready'"
                  :status="panel.state.status"
                  :chapter="panel.key"
                  @retry="retry(panel.key)"
                />
                <div v-else-if="view.sections.runes.status === 'ready'" class="p-3">
                  <RecommendationRow
                    v-for="(page, index) in view.sections.runes.data.pages.slice(
                      0,
                      expandedRunes ? Infinity : 2
                    )"
                    :key="index"
                    :rank="page.rank"
                    layout="runes"
                  >
                    <RunePageDisplay :page="page" />
                    <template #actions>
                      <NButton
                        size="tiny"
                        type="primary"
                        secondary
                        :disabled="
                          !lcs.isConnected ||
                          applying ||
                          !page.primaryStyleId ||
                          !page.secondaryStyleId
                        "
                        :loading="applying"
                        @click="applyRunes(index)"
                        >{{ t('opgg.champion.apply') }}</NButton
                      >
                    </template>

                    <template #metrics>
                      <StatisticValue
                        >{{ percent(page.pickRate)
                        }}<template #caption>{{
                          t('qq101.sampleCount', {
                            count: page.games ?? 0,
                            formatted: formatCount(page.games)
                          })
                        }}</template></StatisticValue
                      >
                      <StatisticValue :color="getWinRateColor(page.winRate)">{{
                        percent(page.winRate)
                      }}</StatisticValue>
                    </template>
                  </RecommendationRow>
                </div>
              </SettingsSection>
              <SettingsSection
                v-if="panel.key === 'trend' || panel.key === 'durations'"
                :section-id="kebabCase(panel.key)"
                :title="t(`qq101.details.${panel.key}`)"
              >
                <SectionRequestStatus
                  v-if="panel.state.status !== 'ready'"
                  :status="panel.state.status"
                  :chapter="panel.key"
                  @retry="retry(panel.key)"
                />
                <WinRateChart v-else-if="panel.chart" :chart="panel.chart" />
              </SettingsSection>
              <MatchupSection
                v-if="panel.key === 'matchups'"
                :tables="panel.tables"
                @champion="openChampion($event)"
              >
                <template v-if="panel.state.status !== 'ready'" #placeholder>
                  <SectionRequestStatus
                    :status="panel.state.status"
                    :chapter="panel.key"
                    @retry="retry(panel.key)"
                  />
                </template>
              </MatchupSection>
              <template v-else-if="panel.key !== 'runes'">
                <SettingsSection
                  v-for="section in panel.tables"
                  :key="section.title"
                  :section-id="kebabCase(section.title)"
                  :title="t(`qq101.details.${section.title}`)"
                >
                  <template #headerSuffix>
                    <div class="flex max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-2">
                      <NRadioGroup
                        v-if="panel.state.status === 'ready' && section.title === 'augments'"
                        v-model:value="rarity"
                        size="small"
                        :aria-label="t('qq101.rarity')"
                      >
                        <NFlex :size="12" class="justify-end">
                          <AugmentRarityRadio
                            v-for="option in augmentRarities"
                            :key="option"
                            :rarity="option"
                          >
                            {{ t(option === 'all' ? 'qq101.all' : `qq101.rarities.${option}`) }}
                          </AugmentRarityRadio>
                        </NFlex>
                      </NRadioGroup>
                      <ImportItemSetButton
                        v-if="section.itemBuilds && section.rows.length"
                        :action="importItemSet"
                      />
                      <ExpandButton
                        v-if="section.rows.length > collapsedRowCount(section)"
                        :expanded="expandedSections.has(section.title)"
                        @update:expanded="toggleSection(section.title, $event)"
                      />
                    </div>
                  </template>
                  <SectionRequestStatus
                    v-if="panel.state.status !== 'ready'"
                    :status="panel.state.status"
                    :chapter="section.title"
                    @retry="retry(panel.key)"
                  />
                  <SectionPlaceholder
                    v-else-if="section.rows.length === 0"
                    :description="t('qq101.empty')"
                  />
                  <RecommendationList
                    v-else
                    :section="section"
                    :rows="
                      section.rows.slice(
                        0,
                        expandedSections.has(section.title) ? Infinity : collapsedRowCount(section)
                      )
                    "
                    @champion="openChampion($event)"
                  />
                </SettingsSection>
              </template>
              <Qq101ItemProgression
                v-if="panel.key === 'build' && view.mode === 'ranked'"
                :slots="
                  view.sections.build.status === 'ready'
                    ? view.sections.build.data.slots
                    : undefined
                "
              >
                <template #actions><ImportItemSetButton :action="importItemSet" /></template>
                <template #placeholder>
                  <SectionRequestStatus
                    :status="panel.state.status"
                    chapter="item-progression"
                    @retry="retry(panel.key)"
                  />
                </template>
              </Qq101ItemProgression>
              <SettingsSection
                v-if="panel.key === 'jungle' && view.mode === 'ranked'"
                section-id="jungle"
                :title="t('qq101.details.route')"
              >
                <template #headerSuffix>
                  <div
                    v-if="panel.state.status === 'ready'"
                    class="flex max-w-full flex-wrap items-center justify-end gap-2"
                  >
                    <Qq101JungleTeamSelect
                      v-model:value="team"
                      size="tiny"
                      class="w-auto! max-w-full"
                    />
                    <Qq101StartingCampSelect
                      v-model:value="camp"
                      size="tiny"
                      class="w-auto! max-w-full"
                      :camps="groups.map((group) => group.startingCamp)"
                      :camp-label="campName"
                    />
                  </div>
                </template>
                <SectionRequestStatus
                  v-if="panel.state.status !== 'ready'"
                  :status="panel.state.status"
                  :chapter="panel.key"
                  @retry="retry(panel.key)"
                />
                <div v-else-if="routes.length" class="p-3">
                  <RecommendationRow
                    v-for="(route, index) in routes"
                    :key="index"
                    :rank="index + 1"
                  >
                    <RecommendationSequence :items="route.camps" ordered>
                      <template #default="{ item: code }">
                        <img
                          v-if="jungleCampIcons.has(code)"
                          :src="jungleCampIcons.get(code)"
                          class="size-7"
                          :alt="campName(code)"
                          :title="campName(code)"
                          draggable="false"
                        />
                        <span v-else class="text-xs">{{ campName(code) }}</span>
                      </template>
                    </RecommendationSequence>

                    <template #metrics>
                      <StatisticValue
                        >{{ percent(route.pickRate)
                        }}<template #caption>{{
                          t('qq101.sampleCount', {
                            count: route.games ?? 0,
                            formatted: formatCount(route.games)
                          })
                        }}</template></StatisticValue
                      >
                      <StatisticValue :color="getWinRateColor(route.winRate)">{{
                        percent(route.winRate)
                      }}</StatisticValue>
                    </template>
                  </RecommendationRow>
                </div>
                <SectionPlaceholder v-else :description="t('qq101.empty')" />
              </SettingsSection>
            </template>
          </div>
        </ChampionTabFrame>
      </NScrollbar>
    </SettingsSectionProvider>
  </div>
</template>
<script setup lang="ts">
import { useScrollbarViewport } from '@renderer-shared/composables/useScrollbarViewport'
import '@secondary-window/components/query-filter/filter-row.css'
import Qq101ModeSelect from '../filters/Qq101ModeSelect.vue'
import Qq101TierSelect from '../filters/Qq101TierSelect.vue'
import Qq101PatchSelect from '../filters/Qq101PatchSelect.vue'
import Qq101PositionSelect from '../filters/Qq101PositionSelect.vue'
import Qq101JungleTeamSelect from '../filters/Qq101JungleTeamSelect.vue'
import Qq101StartingCampSelect from '../filters/Qq101StartingCampSelect.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { SettingsSectionProvider } from '@renderer-shared/components/settings-navigation/section-scope'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import RunePageDisplay from '@secondary-window/components/champion-statistics/RunePageDisplay.vue'
import { useWinRateTheme } from '@secondary-window/components/champion-statistics/theme'
import ExpandButton from '@secondary-window/components/champion-statistics/ExpandButton.vue'
import ImportItemSetButton from '@secondary-window/components/champion-statistics/ImportItemSetButton.vue'
import AugmentRarityRadio from '@secondary-window/components/champion-statistics/AugmentRarityRadio.vue'
import ChampionTabFrame from '@secondary-window/components/champion-tab/ChampionTabFrame.vue'
import ChampionTabHeader from '@secondary-window/components/champion-tab/ChampionTabHeader.vue'
import ChampionTabPlaceholder from '@secondary-window/components/champion-tab/ChampionTabPlaceholder.vue'
import ChampionTabHeaderStat from '@secondary-window/components/champion-tab/ChampionTabHeaderStat.vue'
import { useQq101Page } from '../context'
import { useTranslation } from 'i18next-vue'
import kebabCase from 'lodash/kebabCase'
import { NButton, NFlex, NRadioGroup, NScrollbar } from 'naive-ui'
import { computed, ref } from 'vue'
import RecommendationList from './RecommendationList.vue'
import WinRateChart from './WinRateChart.vue'
import ChampionSectionNavigation from '@secondary-window/components/champion-tab/ChampionSectionNavigation.vue'
import MatchupSection from './MatchupSection.vue'
import Qq101ItemProgression from './Qq101ItemProgression.vue'
import SectionPlaceholder from './SectionPlaceholder.vue'
import SectionRequestStatus from './SectionRequestStatus.vue'
import StatisticValue from '@secondary-window/components/champion-statistics/StatisticValue.vue'
import RecommendationRow from '@secondary-window/components/champion-statistics/RecommendationRow.vue'
import RecommendationSequence from '@secondary-window/components/champion-statistics/RecommendationSequence.vue'
import { formatCount } from '../format'
import { jungleCampIcons } from './jungle-camps'
import { detailPanels, type DetailTable } from './presentation'

const {
  pageState: page,
  patches,
  applying,
  changeMode,
  changePreferences,
  changePosition,
  retry,
  applyRunes,
  importItemSet,
  openChampion
} = useQq101Page()

const { t } = useTranslation()
const { getWinRateColor } = useWinRateTheme()
const lcs = useLeagueClientStore()
const viewport = useScrollbarViewport('scrollbar')

const view = computed(() => page.value.view!)
const modeChange = computed(() => page.value.modeChange)
const readOnly = computed(() => Boolean(page.value.currentGame))

const summary = computed(() => {
  const data = view.value

  if (data.mode === 'ranked') {
    const positions = data.sections.positions

    return positions.status === 'ready'
      ? positions.data.positions.find((position) => position.position === data.position)
      : null
  }

  return data.summary.status === 'ready' ? data.summary.data.champions[0] : null
})

const positionGate = computed(() => {
  if (view.value.mode !== 'ranked' || view.value.position) {
    return null
  }

  const status = view.value.sections.positions.status
  if (status === 'idle' || status === 'loading') {
    return 'loading'
  }

  return status === 'error' ? 'error' : 'empty'
})

const previousPatch = computed(() => {
  if (view.value.mode !== 'ranked') {
    return null
  }

  const index = patches.value.indexOf(view.value.patch)

  return index >= 0 ? (patches.value[index + 1] ?? null) : null
})

const expandedRunes = ref(false)
const expandedSections = ref(new Set<string>())

const toggleSection = (key: string, expanded: boolean) => {
  const next = new Set(expandedSections.value)
  expanded ? next.add(key) : next.delete(key)
  expandedSections.value = next
}

const augmentRarities = ['all', 'kSilver', 'kGold', 'kPrismatic'] as const
const rarity = ref('all')

const panels = computed(() => detailPanels(view.value, rarity.value))

const positions = computed(() =>
  view.value.mode === 'ranked' && view.value.sections.positions.status === 'ready'
    ? view.value.sections.positions.data.positions.map((p) => p.position)
    : []
)

const collapsedRowCount = (table: DetailTable) => (table.title === 'skillOrder' ? 2 : 5)

const team = ref(100)
const camp = ref('all')

const groups = computed(() =>
  view.value.mode === 'ranked' && view.value.sections.jungle.status === 'ready'
    ? view.value.sections.jungle.data.groups.filter((g) => g.teamId === team.value)
    : []
)

const campName = (code: string) => (jungleCampIcons.has(code) ? t(`qq101.camps.${code}`) : code)

const routes = computed(() => {
  const selected = groups.value.filter((g) =>
    camp.value === 'all' ? g.startingCamp === null : g.startingCamp === camp.value
  )

  return (selected.length ? selected : camp.value === 'all' ? groups.value : []).flatMap(
    (g) => g.routes
  )
})

const percent = (value: number | null) => (value === null ? '—' : `${(value * 100).toFixed(2)}%`)
</script>
