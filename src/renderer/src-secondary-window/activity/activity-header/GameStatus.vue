<template>
  <StatusStack v-if="position || teamIdentifier" class="text-sm">
    <span v-if="position" class="flex items-center gap-1.5">
      <PositionIcon :position="position" aria-hidden="true" />
      {{ t(`positions.${position}`, { ns: 'common' }) }}
    </span>

    <span v-if="teamIdentifier" class="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        class="size-2.5 shrink-0 rounded-full border border-white/20"
        :class="getTeamIndicatorColorClass(teamIdentifier)"
      ></span>
      {{ t(`activity.header.side.${teamIdentifier}`) }}
    </span>
  </StatusStack>
</template>

<script setup lang="ts">
import PositionIcon from '@renderer-shared/components/icons/position-icons/PositionIcon.vue'
import { getTeamIndicatorColorClass } from '@renderer-shared/components/ongoing-game-panel/utils/theme'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { EMPTY_PUUID } from '@shared/constants/common'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

import StatusStack from './StatusStack.vue'

const { stage } = defineProps<{ stage: 'champ-select' | 'in-game' }>()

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

const localPick = computed(() => {
  const select = lcs.champSelect.session
  if (stage !== 'champ-select' || !select) {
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

  if (stage === 'champ-select') {
    switch (localPick.value?.team) {
      case 1:
      case 100:
        return 'TEAM-100'
      case 2:
      case 200:
        return 'TEAM-200'
    }
  }

  if (stage === 'in-game' && (game.phase === 'InProgress' || game.phase === 'Reconnect')) {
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
