<template>
  <div class="flex min-h-0 min-w-0 flex-col">
    <ActivityHeader
      v-if="stage"
      :mode-name="session?.gameData.queue.name || session?.map?.gameModeShortName"
      :phase-name="t(`activity.header.phase.${stage}`)"
      :map-name="session?.map?.name"
      :map-icon="session?.map?.assets?.['game-select-icon-hover']"
    >
      <ActivityHeaderStatus :stage="stage" />
    </ActivityHeader>

    <NScrollbar class="h-0 min-h-0 flex-1">
      <div class="flex flex-col gap-6 px-3 pb-2" :class="stage ? 'pt-2' : 'pt-6'">
        <KeepAlive>
          <ChampSelect v-if="stage === 'champ-select'" />
        </KeepAlive>
        <ActivityQuickSettings :in-champ-select="stage === 'champ-select'" />
      </div>
    </NScrollbar>
  </div>
</template>

<script setup lang="ts">
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useTranslation } from 'i18next-vue'
import { NScrollbar } from 'naive-ui'
import { computed } from 'vue'

import ChampSelect from './ChampSelect.vue'
import ActivityHeader from './activity-header/ActivityHeader.vue'
import ActivityHeaderStatus from './activity-header/ActivityHeaderStatus.vue'
import ActivityQuickSettings from './quick-settings/ActivityQuickSettings.vue'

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
</script>
