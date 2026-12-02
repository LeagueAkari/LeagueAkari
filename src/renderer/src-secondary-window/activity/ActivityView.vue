<template>
  <div class="flex min-h-0 min-w-0 flex-col">
    <ActivityHeader
      v-if="stage"
      :mode-name="session?.gameData.queue.name || session?.map?.gameModeShortName"
      :phase-name="t(`activity.header.phase.${stage}`)"
      :map-name="session?.map?.name"
      :map-icon="session?.map?.assets?.['game-select-icon-hover']"
    >
      <LoungeStatus v-if="inLounge" />
      <div v-else-if="teamIdentifier || position" class="flex shrink-0 items-center gap-3 text-sm">
        <span v-if="teamIdentifier" class="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            class="size-2.5 shrink-0 rounded-full border border-white/20"
            :class="getTeamIndicatorColorClass(teamIdentifier)"
          ></span>
          {{ t(`activity.header.side.${teamIdentifier}`) }}
        </span>

        <span v-if="position" class="flex items-center gap-1.5">
          <PositionIcon :position="position" aria-hidden="true" />
          {{ t(`positions.${position}`, { ns: 'common' }) }}
        </span>
      </div>
    </ActivityHeader>

    <KeepAlive>
      <ChampSelect v-if="stage === 'champ-select'" class="h-0 min-h-0 flex-1" />
      <NScrollbar v-else-if="inLounge" class="h-0 min-h-0 flex-1">
        <LoungeOperations class="px-3 py-2" />
      </NScrollbar>
      <Placeholder v-else :idle="!stage" class="h-0 min-h-0 flex-1" />
    </KeepAlive>
  </div>
</template>

<script setup lang="ts">
import PositionIcon from '@renderer-shared/components/icons/position-icons/PositionIcon.vue'
import { getTeamIndicatorColorClass } from '@renderer-shared/components/ongoing-game-panel/utils/theme'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { EMPTY_PUUID } from '@shared/constants/common'
import { useTranslation } from 'i18next-vue'
import { NScrollbar } from 'naive-ui'
import { computed } from 'vue'

import ChampSelect from './ChampSelect.vue'
import LoungeOperations from './LoungeOperations.vue'
import Placeholder from './Placeholder.vue'
import ActivityHeader from './activity-header/ActivityHeader.vue'
import LoungeStatus from './activity-header/LoungeStatus.vue'

const twoTeamModes = new Set([
  'CLASSIC',
  'ARAM',
  'KIWI',
  'URF',
  'SNOWURF',
  'ULTBOOK',
  'ONEFORALL',
  'NEXUSBLITZ',
  'BRAWL',
  'ARSR',
  'ASSASSINATE',
  'FIRSTBLOOD',
  'PROJECT',
  'DOOMBOTSTEEMO',
  'RUBY',
  'PRACTICETOOL'
])

const { t } = useTranslation()
const lcs = useLeagueClientStore()
const session = computed(() => lcs.gameflow.session)

const stage = computed(() => {
  switch (lcs.gameflow.phase) {
    case 'Lobby':
      return 'lobby'
    case 'Matchmaking':
      return 'matchmaking'
    case 'ReadyCheck':
      return 'ready-check'
    case 'ChampSelect':
      return lcs.champSelect.session?.isSpectating ? 'spectating' : 'champ-select'
    case 'GameStart':
    case 'InProgress':
    case 'Reconnect':
      return 'in-game'
    case 'WatchInProgress':
      return 'spectating'
    default:
      return null
  }
})

const inLounge = computed(
  () => stage.value === 'lobby' || stage.value === 'matchmaking' || stage.value === 'ready-check'
)

const localPick = computed(() => {
  const select = lcs.champSelect.session
  if (stage.value !== 'champ-select' || !select) {
    return
  }

  return select.myTeam.find((player) => player.cellId === select.localPlayerCellId)
})

const position = computed(() => {
  const assigned = localPick.value?.assignedPosition?.toLowerCase()

  return assigned && ['top', 'jungle', 'middle', 'bottom', 'utility'].includes(assigned)
    ? assigned
    : null
})

const teamIdentifier = computed(() => {
  const game = session.value
  const queue = game?.gameData.queue
  if (!queue || queue.type === 'CHERRY' || !twoTeamModes.has(queue.gameMode)) {
    return null
  }

  if (stage.value === 'champ-select') {
    switch (localPick.value?.team) {
      case 1:
      case 100:
        return 'TEAM-100'
      case 2:
      case 200:
        return 'TEAM-200'
    }
  }

  if (stage.value === 'in-game' && (game.phase === 'InProgress' || game.phase === 'Reconnect')) {
    const puuid = lcs.summoner.me?.puuid
    if (!puuid || puuid === EMPTY_PUUID) {
      return null
    }

    if (game.gameData.teamOne.some((player) => player.puuid === puuid)) {
      return 'TEAM-100'
    }

    if (game.gameData.teamTwo.some((player) => player.puuid === puuid)) {
      return 'TEAM-200'
    }
  }

  return null
})
</script>
