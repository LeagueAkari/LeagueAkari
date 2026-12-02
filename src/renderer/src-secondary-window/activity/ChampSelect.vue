<template>
  <ChampionBenchPanel />
  <AutomationPlan />
  <SkinSelectionMini />
  <ChampSelectOperations />
</template>

<script setup lang="ts">
import {
  AutomationPlan,
  ChampSelectOperations,
  SkinSelectionMini
} from '@renderer-shared/components/champ-select-assistant'

import ChampionBenchPanel from './champion-bench/ChampionBenchPanel.vue'
</script>
