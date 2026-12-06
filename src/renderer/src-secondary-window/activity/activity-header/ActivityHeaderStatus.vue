<template>
  <LobbyStatus v-if="stage === 'lobby'" class="stage-content" />
  <MatchmakingStatus v-else-if="stage === 'matchmaking'" class="stage-content" />
  <ReadyCheckStatus v-else-if="stage === 'ready-check'" class="stage-content" />
  <ChampSelectStatus v-else-if="stage === 'champ-select'" class="stage-content" />
  <GameStatus v-else-if="stage === 'in-game'" stage="in-game" class="stage-content" />
</template>

<script setup lang="ts">
import ChampSelectStatus from './ChampSelectStatus.vue'
import GameStatus from './GameStatus.vue'
import LobbyStatus from './LobbyStatus.vue'
import MatchmakingStatus from './MatchmakingStatus.vue'
import ReadyCheckStatus from './ReadyCheckStatus.vue'

defineProps<{
  stage: 'lobby' | 'matchmaking' | 'ready-check' | 'champ-select' | 'in-game' | 'spectating'
}>()
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .stage-content {
    animation: stage-enter 160ms ease-out;
  }
}

@keyframes stage-enter {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
}
</style>
