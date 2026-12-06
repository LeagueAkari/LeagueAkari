<template>
  <div
    v-if="participant && team"
    class="transition-width bg-la-card @container relative box-border flex w-full overflow-hidden rounded border border-solid select-none"
    :class="cardBorderClass"
    :style="{ height: `${MATCH_CARD_COLLAPSED_HEIGHT_PX}px` }"
  >
    <!-- main content -->
    <div class="z-1 flex min-w-0 flex-1 gap-2 px-4 py-1">
      <!-- stats content -->
      <div class="z-2 my-1 flex min-w-0 flex-1 flex-col justify-between">
        <!-- 上半部分：英雄头像 + stats line -->
        <div class="flex h-12 gap-2">
          <!-- champion icon -->
          <div class="flex w-17.5 shrink-0 items-center">
            <div class="relative" :class="{ contents: !shouldShowCrown && !participant.position }">
              <ChampionIcon
                :champion-id="participant.championId"
                class="relative -left-0.5 box-border size-11 rounded-lg border-2 border-solid"
                :class="{
                  'border-la-match-card-win-border/80': winStyleType === 'win',
                  'border-la-match-card-loss-border/80': winStyleType === 'loss',
                  'border-la-line/80': winStyleType === 'neutral'
                }"
              />

              <!-- top1 头顶上方的皇冠 -->
              <div
                v-if="shouldShowCrown"
                class="absolute top-0 left-[calc(50%-2px)] -translate-x-1/2 -translate-y-1/2"
              >
                <NIcon class="text-orange-600 dark:text-yellow-500">
                  <Crown />
                </NIcon>
              </div>

              <!-- position -->
              <div
                v-if="participant.position"
                class="absolute right-0 bottom-0 rounded-sm bg-black/60 p-0.5 dark:bg-black/80"
              >
                <PositionIcon
                  :position="participant.position"
                  class="text-5 block! text-white/80"
                />
              </div>
            </div>
          </div>

          <!-- stats line -->
          <div class="flex min-w-0 flex-1 items-center gap-2">
            <!-- spells + runes -->
            <div v-if="displayParts.spells || displayParts.runes" class="flex gap-0.5">
              <!-- spells -->
              <div
                v-if="displayParts.spells && (participant.spells[0] || participant.spells[1])"
                class="flex flex-col gap-0.5"
              >
                <SummonerSpellDisplay :spell-id="participant.spells[0]" :size="20" />
                <SummonerSpellDisplay :spell-id="participant.spells[1]" :size="20" />
              </div>

              <!-- runes / styles -->
              <div v-if="displayParts.runes && perks" class="flex flex-col gap-0.5">
                <PerkDisplay :perk-id="perks.primaryPerkId" :size="20" />
                <PerkstyleDisplay :perkstyle-id="perks.subPerkStyleId" :size="20" />
              </div>
            </div>

            <!-- augments -->
            <div v-if="displayParts.augments" class="hidden grid-cols-3 gap-0.5 @[680px]:grid">
              <AugmentDisplay
                v-for="augment of participant.augments"
                :key="augment"
                :augment-id="augment"
                :size="20"
              />
            </div>

            <!-- spacer -->
            <div class="w-0"></div>

            <!-- KDA + DMG -->
            <NPopover :delay="300">
              <template #trigger>
                <div class="flex gap-2">
                  <!-- KDA -->
                  <div class="min-w-22">
                    <div class="flex items-center justify-center gap-0.5">
                      <div class="text-la-fg text-base font-bold">
                        {{ participant.kills }}
                      </div>
                      <div class="text-la-fg/60 mx-px text-xs">/</div>
                      <div class="text-base font-bold text-red-600 dark:text-red-300">
                        {{ participant.deaths }}
                      </div>
                      <div class="text-la-fg/60 mx-px text-xs">/</div>
                      <div class="text-la-fg text-base font-bold">
                        {{ participant.assists }}
                      </div>
                    </div>

                    <!-- KDA value -->
                    <div
                      class="flex justify-center text-xs text-yellow-700 dark:text-yellow-200"
                      v-if="
                        participant.deaths === 0 &&
                        (participant.kills > 0 || participant.assists > 0)
                      "
                    >
                      {{ t('matchCard.overview.perfect') }}
                      ({{ (participant.killParticipation * 100).toFixed(0) }}%)
                    </div>

                    <div class="flex justify-center gap-1" v-else>
                      <div class="text-la-fg/80 text-xs">
                        {{ participant.kda.toFixed(2) }}
                      </div>
                      <div class="text-la-fg/80 text-xs">
                        ({{ (participant.killParticipation * 100).toFixed(0) }}%)
                      </div>
                    </div>
                  </div>

                  <!-- dmg -->
                  <div class="min-w-22">
                    <div class="text-center text-base font-bold">
                      {{
                        (
                          (participant.totalDamageDealtToChampions /
                            (teams.teamStatMap[participant.teamIdentifier]
                              .totalDamageDealtToChampions || 1)) *
                          100
                        ).toFixed(0)
                      }}%
                    </div>

                    <div class="flex justify-center gap-1">
                      <div class="text-la-fg/80 text-xs">
                        {{ formatExtremeNumber(participant.totalDamageDealtToChampions) }}
                      </div>
                      <div class="text-la-fg/60 text-xs">
                        {{ t('matchCard.overview.damage') }}
                      </div>
                    </div>
                  </div>

                  <!-- cs -->
                  <div class="hidden min-w-22 @min-[700px]:block" v-if="displayParts.cs">
                    <div class="text-center text-base font-bold">
                      {{ formatExtremeNumber(participant.cs) }}
                      <span class="text-la-fg/60 text-[11px] font-normal">{{
                        t('matchCard.overview.cs')
                      }}</span>
                    </div>

                    <div class="flex justify-center gap-1">
                      <div class="text-la-fg/80 text-xs">
                        {{ (participant.cs / (basicInfo.gameDuration / 60)).toFixed(1) }}
                      </div>
                      <div class="text-la-fg/60 text-xs">
                        {{ t('matchCard.overview.csPerMin') }}
                      </div>
                    </div>
                  </div>
                </div>
              </template>
              <RadarChart :puuid="puuid" />
            </NPopover>
          </div>
        </div>

        <!-- 下半部分：胜利结果 + tags -->
        <div class="flex items-center gap-2">
          <!-- result -->
          <div class="min-w-17.5 shrink-0">
            <div
              :class="{
                'text-blue-600 dark:text-blue-300': winStyleType === 'win',
                'text-red-700 dark:text-red-300': winStyleType === 'loss',
                'text-la-fg/80 dark:text-la-fg': winStyleType === 'neutral'
              }"
              class="text-sm leading-none font-bold"
            >
              {{
                gameResultName(
                  team.subteamPlacement,
                  team.winResult,
                  team.isSurrender,
                  resources.runtime.locale
                )
              }}
            </div>
          </div>

          <!-- items -->
          <div class="flex gap-0.5">
            <ItemDisplay
              v-for="item of participant.items.slice(0, 6)"
              :key="item"
              :item-id="item"
              :size="20"
            />

            <ItemDisplay :item-id="participant.items[6]" :size="20" is-trinket />
            <ItemDisplay
              v-if="participant.roleBoundItem"
              :item-id="participant.roleBoundItem"
              :size="20"
            />
          </div>

          <!-- tags line -->
          <div class="min-w-0 flex-1">
            <ManyTags />
          </div>
        </div>

        <!-- info line -->
        <div class="flex">
          <!-- queue name -->
          <div class="text-la-fg dark:text-la-fg/80 text-xs">
            {{ resources.queues.name(basicInfo.queueId) }}
          </div>
          <div class="text-la-fg/40 mx-1 text-xs">·</div>

          <!-- duration hh:mm:ss (pad 0) -->
          <!-- advanced: from -> to -->
          <div class="text-la-fg/80 dark:text-la-fg/60 text-xs">
            {{ formatSeconds(basicInfo.gameDuration) }}
          </div>
          <div class="text-la-fg/60 dark:text-la-fg/40 mx-1 text-xs">·</div>

          <!-- should show the specific time if hover -->
          <div class="text-la-fg/80 dark:text-la-fg/60 text-xs" :title="gameCreationTitle">
            {{ formattedRelativeTime }}
          </div>
          <div class="text-la-fg/60 dark:text-la-fg/40 mx-1 text-xs">·</div>
          <div class="text-la-fg/80 dark:text-la-fg/60 flex-1 truncate text-xs">
            {{ mapName }}
          </div>
        </div>
      </div>

      <!-- player list (5x5 team only) -->
      <div v-if="basicInfo.isTwoTeam" class="player-list z-2 my-1 flex gap-2">
        <!-- teams -->
        <div
          v-for="team of twoTeams"
          :key="team[0].teamIdentifier"
          class="flex min-w-0 flex-1 flex-col justify-between gap-0.5"
        >
          <!-- team players -->
          <div
            v-for="player in team"
            :key="player.puuid"
            class="group flex cursor-pointer items-center gap-1"
          >
            <!-- player champion avatar -->
            <ChampionIcon :champion-id="player.championId" class="size-4 shrink-0 rounded" />

            <!-- maybe a bot player -->
            <NIcon class="text-la-fg/80" v-if="!player.puuid || player.puuid === EMPTY_PUUID">
              <Robot />
            </NIcon>

            <NTooltip :keep-alive-on-hover="false">
              <template #trigger>
                <div
                  class="group-hover:text-la-fg truncate text-xs transition-colors"
                  :class="{
                    'text-la-fg/90 font-bold': player.puuid === puuid,
                    'text-la-fg/80': player.puuid !== puuid
                  }"
                  @click="navigateToSummonerByPuuid(player.puuid)"
                  @mousedown="handleMouseDown"
                  @mouseup="handleMouseUp($event, player.puuid)"
                >
                  {{ hidePrivacy ? resources.champions.name(player.championId) : player.gameName }}
                </div>
              </template>
              <div class="flex items-center gap-1 text-xs" v-if="!hidePrivacy">
                <span class="font-bold">{{ player.gameName }}</span>
                <span v-if="player.tagLine" class="text-white/80">#{{ player.tagLine }}</span>
              </div>
              <div class="flex items-center gap-1 text-xs" v-else>
                <span class="font-bold">{{ resources.champions.name(player.championId) }}</span>
              </div>
            </NTooltip>
          </div>

          <!-- spacer -->
          <div v-for="i in 5 - team.length" :key="i" class="h-4"></div>
        </div>
      </div>

      <div
        v-else-if="basicInfo.isCherrySubteam && !isThreePlayerCherryMode"
        class="player-list z-2 my-1 grid grid-flow-col grid-cols-2 grid-rows-2 gap-x-2"
      >
        <!-- teams -->
        <div
          v-for="team of cherryWinningTeams"
          :key="team[0].teamIdentifier"
          class="flex min-w-0 flex-col justify-center gap-1"
        >
          <!-- team players -->
          <div
            v-for="player in team"
            :key="player.puuid"
            class="group flex cursor-pointer items-center gap-1"
          >
            <!-- placement -->
            <div
              class="bg-la-tint/10 text-la-fg/80 size-4 shrink-0 rounded-full text-center text-[11px] leading-4"
            >
              {{ player.subteamPlacement }}
            </div>

            <!-- player champion avatar -->
            <ChampionIcon :champion-id="player.championId" class="size-4 shrink-0 rounded" />

            <NIcon class="text-la-fg/80" v-if="!player.puuid || player.puuid === EMPTY_PUUID">
              <Robot />
            </NIcon>

            <NTooltip :keep-alive-on-hover="false">
              <template #trigger>
                <div
                  class="group-hover:text-la-fg truncate text-xs transition-colors"
                  :class="{
                    'text-la-fg/90 font-bold': player.puuid === puuid,
                    'text-la-fg/80': player.puuid !== puuid
                  }"
                  @click="navigateToSummonerByPuuid(player.puuid)"
                  @mousedown="handleMouseDown"
                  @mouseup="handleMouseUp($event, player.puuid)"
                >
                  {{ hidePrivacy ? resources.champions.name(player.championId) : player.gameName }}
                </div>
              </template>
              <div class="flex items-center gap-1 text-xs" v-if="!hidePrivacy">
                <span class="font-bold">{{ player.gameName }}</span>
                <span v-if="player.tagLine" class="text-white/80">#{{ player.tagLine }}</span>
              </div>
              <div class="flex items-center gap-1 text-xs" v-else>
                <span class="font-bold">{{ resources.champions.name(player.championId) }}</span>
              </div>
            </NTooltip>
          </div>
        </div>
      </div>

      <div
        v-else-if="basicInfo.isCherrySubteam"
        class="player-list z-2 my-3 grid grid-flow-col grid-cols-2 grid-rows-3 content-center gap-x-2 gap-y-1"
      >
        <!-- teams -->
        <div
          v-for="team of cherryTeams"
          :key="team[0].teamIdentifier"
          class="flex min-w-0 items-center gap-1"
        >
          <!-- placement -->
          <div
            class="bg-la-tint/10 text-la-fg/80 size-4 shrink-0 rounded-full text-center text-[11px] leading-4"
          >
            {{ team[0].subteamPlacement }}
          </div>

          <!-- team players -->
          <NTooltip v-for="player in team" :key="player.participantId" :keep-alive-on-hover="false">
            <template #trigger>
              <div
                class="relative cursor-pointer transition-[filter] hover:brightness-110"
                @click="navigateToSummonerByPuuid(player.puuid)"
                @mousedown="handleMouseDown"
                @mouseup="handleMouseUp($event, player.puuid)"
              >
                <ChampionIcon
                  :champion-id="player.championId"
                  class="size-4 shrink-0 rounded"
                  :class="{ 'ring-la-line/60 dark:ring-la-line/70 ring-1': player.puuid === puuid }"
                />
                <NIcon
                  class="text-la-fg/80 absolute -right-1 -bottom-1 text-[10px]"
                  v-if="!player.puuid || player.puuid === EMPTY_PUUID"
                >
                  <Robot />
                </NIcon>
              </div>
            </template>
            <div class="flex items-center gap-1 text-xs" v-if="!hidePrivacy">
              <span class="font-bold">{{ player.gameName }}</span>
              <span v-if="player.tagLine" class="text-white/80">#{{ player.tagLine }}</span>
            </div>
            <div class="flex items-center gap-1 text-xs" v-else>
              <span class="font-bold">{{ resources.champions.name(player.championId) }}</span>
            </div>
          </NTooltip>
        </div>
      </div>
    </div>

    <!-- right-end expand icon -->
    <div
      @click="$emit('toggle-expand')"
      class="border-l-la-line/10 hover:bg-la-tint/5 active:bg-la-tint/5 hover:dark:bg-la-tint/10 bg-la-card/20 dark:bg-la-tint/5 z-1 flex w-8 cursor-pointer items-center justify-center border-t-0 border-r-0 border-b-0 border-l border-solid transition-colors"
    >
      <NIcon
        class="text-la-fg/60 text-base"
        :class="{ '-rotate-90': !isExpanded, 'rotate-90': isExpanded }"
      >
        <ArrowBackIosFilled />
      </NIcon>
    </div>

    <!-- shadow for win / loss -->
    <div
      class="absolute top-0 left-0 z-0 h-full w-full"
      :class="{
        'bg-la-match-card-win': winStyleType === 'win',
        'bg-la-match-card-loss': winStyleType === 'loss',
        'bg-la-match-card-neutral': winStyleType === 'neutral'
      }"
    />
  </div>
</template>

<script lang="ts" setup>
import PositionIcon from '@renderer-shared/components/icons/position-icons/PositionIcon.vue'
import { useNumberFormatter } from '@renderer-shared/composables/useNumberFormatter'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { EMPTY_PUUID } from '@shared/constants/common'
import { getCherryWinningTeamCount } from '@shared/data-adapter/match-history/cherry'
import { Crown, Robot } from '@vicons/fa'
import { ArrowBackIosFilled } from '@vicons/material'
import { useIntervalFn } from '@vueuse/core'
import dayjs from 'dayjs'
import { useTranslation } from 'i18next-vue'
import { NIcon, NPopover, NTooltip } from 'naive-ui'
import { computed, ref } from 'vue'

import AugmentDisplay from '../widgets/AugmentDisplay.vue'
import ChampionIcon from '../widgets/ChampionIcon.vue'
import ItemDisplay from '../widgets/ItemDisplay.vue'
import PerkDisplay from '../widgets/PerkDisplay.vue'
import PerkstyleDisplay from '../widgets/PerkstyleDisplay.vue'
import SummonerSpellDisplay from '../widgets/SummonerSpellDisplay.vue'
import { MATCH_CARD_COLLAPSED_HEIGHT_PX } from './constants'
import { useMatchCard } from './context'
import { useGameResultName } from './utils/text'
import { useCardBorderClass, useWinResultStyleType } from './utils/theme'
import { formatSeconds } from './utils/time'
import ManyTags from './widgets/ManyTags.vue'
import RadarChart from './widgets/RadarChart.vue'

defineEmits<{
  'toggle-expand': []
}>()

const {
  puuid,
  basicInfo,
  teams,
  participants,
  isExpanded,
  hidePrivacy,
  navigateToSummonerByPuuid
} = useMatchCard()

const { formatExtremeNumber } = useNumberFormatter()

const gameResultName = useGameResultName()

const resources = useAkariResourceProvider()
const { t } = useTranslation()

// 典型的 100 / 200 红蓝队方法
const twoTeams = computed(() => {
  if (!basicInfo.value.isTwoTeam) return []

  const teamIdentifiers = teams.value.teamStatsArr.map((t) => t.teamIdentifier).slice(0, 2)
  return teamIdentifiers.map((i) => {
    return participants.value.filter((s) => s.teamIdentifier === i).slice(0, 5) // 5 是战绩卡片的最大容纳量
  })
})

const cherryTeams = computed(() => {
  if (!basicInfo.value.isCherrySubteam) return []

  const teamIdentifiers = teams.value.teamStatsArr
    .toSorted((a, b) => a.subteamPlacement - b.subteamPlacement)
    .map((t) => t.teamIdentifier)

  return teamIdentifiers.map((i) => {
    return participants.value
      .filter((s) => s.teamIdentifier === i)
      .toSorted((a, b) => a.participantId - b.participantId)
  })
})

const cherryWinningTeams = computed(() => {
  if (!basicInfo.value.isCherrySubteam) return []

  const winningTeamCount = getCherryWinningTeamCount(teams.value.teamStatsArr.length)

  return cherryTeams.value
    .filter((team) => team[0]?.subteamPlacement <= winningTeamCount)
    .slice(0, winningTeamCount)
})

const isThreePlayerCherryMode = computed(() => {
  return cherryTeams.value.some((team) => team.length === 3)
})

const shouldShowCrown = computed(() => {
  return participant.value?.subteamPlacement === 1
})

// 自己相关的数据
const participant = computed(() => {
  return participants.value.find((s) => s.puuid === puuid.value)
})

const team = computed(() => {
  if (!participant.value) return null

  return teams.value.teamStatMap[participant.value.teamIdentifier]
})

const perks = computed(() => {
  if (!participant.value) return null

  const { styles } = participant.value.perks

  const primaryStyle = styles[0]
  const subStyle = styles[1]

  // no id 0, no null
  if (!primaryStyle || !subStyle || !primaryStyle.selections[0]?.perk || !subStyle.style) {
    return null
  }

  return {
    primaryPerkId: primaryStyle.selections[0].perk,
    subPerkStyleId: subStyle.style
  }
})

// UI 有些地方可以不用展示
const displayParts = computed(() => {
  return {
    spells: true,
    augments: basicInfo.value.gameMode === 'CHERRY' || basicInfo.value.gameMode === 'KIWI',
    runes: basicInfo.value.gameMode !== 'CHERRY' && basicInfo.value.gameMode !== 'KIWI',
    items: true,
    cs: basicInfo.value.gameMode === 'CLASSIC'
  }
})

const mapName = computed(() => {
  return resources.maps.name(basicInfo.value.mapId, {
    gameModeMutators: basicInfo.value.gameModeMutators
  })
})

const winStyleType = useWinResultStyleType()
const cardBorderClass = useCardBorderClass()

const formattedRelativeTime = ref('')
const gameCreationTitle = computed(() => {
  return dayjs(basicInfo.value.gameCreation).format('YYYY-MM-DD HH:mm:ss:SSS')
})

useIntervalFn(
  () => {
    const date = dayjs(basicInfo.value.gameCreation).locale(resources.runtime.locale.toLowerCase())
    if (dayjs().diff(date, 'day', true) > 3) {
      formattedRelativeTime.value = date.format('YYYY-MM-DD HH:mm')
    } else {
      formattedRelativeTime.value = date.fromNow()
    }
  },
  60000,
  { immediateCallback: true, immediate: true }
)

const handleMouseDown = (event: MouseEvent) => {
  if (event.button === 1) {
    event.preventDefault()
  }
}

const handleMouseUp = (event: MouseEvent, puuid: string) => {
  if (event.button === 1) {
    navigateToSummonerByPuuid(puuid, false)
  }
}
</script>

<style scoped>
.player-list {
  /* Grow into the extra card width while preserving the stats area at compact sizes. */
  width: clamp(168px, calc(100cqw - 584px), 280px);
  flex-shrink: 0;
}
</style>
