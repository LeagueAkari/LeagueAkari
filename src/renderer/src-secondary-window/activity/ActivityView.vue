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
      <span v-else-if="position" class="flex shrink-0 items-center gap-1.5 text-sm">
        <PositionIcon :position="position" aria-hidden="true" />
        {{ t(`positions.${position}`, { ns: 'common' }) }}
      </span>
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
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useTranslation } from 'i18next-vue'
import { NScrollbar } from 'naive-ui'
import { computed } from 'vue'

import ChampSelect from './ChampSelect.vue'
import LoungeOperations from './LoungeOperations.vue'
import Placeholder from './Placeholder.vue'
import ActivityHeader from './activity-header/ActivityHeader.vue'
import LoungeStatus from './activity-header/LoungeStatus.vue'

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

const position = computed(() => {
  const select = lcs.champSelect.session
  if (stage.value !== 'champ-select' || !select) {
    return
  }

  const self = select.myTeam.find((player) => player.cellId === select.localPlayerCellId)
  const assigned = self?.assignedPosition?.toLowerCase()

  return assigned && ['top', 'jungle', 'middle', 'bottom', 'utility'].includes(assigned)
    ? assigned
    : null
})
</script>
