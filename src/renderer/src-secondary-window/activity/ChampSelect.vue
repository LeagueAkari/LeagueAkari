<template>
  <ChampionBenchPanel />
  <AutomationPlan />
  <SkinPickerPanel v-if="windowStore.settings.showSkinSelector && lcs.isConnected" />
  <ChampSelectOperations />
</template>

<script setup lang="ts">
import {
  AutomationPlan,
  ChampSelectOperations
} from '@renderer-shared/components/champ-select-assistant'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useSecondaryWindowStore } from '@renderer-shared/shards/window-manager/store'

import ChampionBenchPanel from './champion-bench/ChampionBenchPanel.vue'
import SkinPickerPanel from './skin-picker/SkinPickerPanel.vue'

const lcs = useLeagueClientStore()
const windowStore = useSecondaryWindowStore()
</script>
