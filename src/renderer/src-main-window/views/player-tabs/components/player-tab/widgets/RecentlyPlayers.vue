<template>
  <SettingsSection
    v-if="players.length"
    :title="
      side === 'ally'
        ? t('playerTabs.recentPlayers.teammatesTitle')
        : t('playerTabs.recentPlayers.opponentsTitle')
    "
  >
    <div class="flex flex-col gap-1.5 p-3">
      <div class="flex items-center gap-1.5" v-for="(p, index) of players" :key="p.targetPuuid">
        <LcuImage
          class="size-4.5 shrink-0 rounded-sm"
          :src="profileIconUri(p.targetProfileIconId)"
        />
        <div
          class="group flex min-w-0 cursor-pointer items-end"
          @click="() => navigateToSummonerByPuuid(p.targetPuuid, true)"
          @mouseup.prevent="(event) => handleMouseUp(event, p.targetPuuid)"
          @mousedown="handleMouseDown"
        >
          <StreamerModeMaskedText>
            <template #masked>
              <span
                class="text-la-fg/95 dark:text-la-fg truncate text-xs transition-all group-hover:brightness-125"
              >
                {{ maskedSummonerName(p.targetPuuid, index) }}
              </span>
            </template>
            <span
              class="text-la-fg/95 dark:text-la-fg truncate text-xs transition-all group-hover:brightness-125"
            >
              {{ p.targetGameName }}
            </span>
            <span
              class="text-la-fg/60 ml-0.5 shrink-0 text-[11px] transition-all group-hover:brightness-125"
            >
              #{{ p.targetTagLine }}
            </span>
          </StreamerModeMaskedText>
        </div>
        <span class="text-la-fg/60 ml-auto shrink-0 text-xs tabular-nums">
          {{ p.win }} {{ t('playerTabs.recentPlayers.win') }} {{ p.lose }}
          {{ t('playerTabs.recentPlayers.lose') }}
        </span>
      </div>
    </div>
  </SettingsSection>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import StreamerModeMaskedText from '@renderer-shared/components/StreamerModeMaskedText.vue'
import { useStreamerModeMaskedText } from '@renderer-shared/composables/useStreamerModeMaskedText'
import { profileIconUri } from '@renderer-shared/shards/league-client/game-data-assets'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

import { usePlayerTab } from '../context'
import { useMatchHistory } from '../data/match-history'

const RECENTLY_PLAYED_PLAYER_THRESHOLD = 2

const props = defineProps<{
  side?: 'enemy' | 'ally'
}>()

const { t } = useTranslation()

const { navigateToSummonerByPuuid } = usePlayerTab()
const { relationship } = useMatchHistory()
const { summonerName: maskedSummonerName } = useStreamerModeMaskedText()

const players = computed(() => {
  const isOpponent = props.side === 'enemy'

  return Object.values(relationship.value)
    .map((a) => {
      const filteredGames = a.games.filter((g) => g.isOpponent === isOpponent)
      return { ...a, games: filteredGames }
    })
    .filter((a) => a.games.length >= RECENTLY_PLAYED_PLAYER_THRESHOLD)
    .map((a) => {
      const win = a.games.filter((g) => (isOpponent ? !g.win : g.win)).length
      const lose = a.games.filter((g) => (isOpponent ? g.win : !g.win)).length
      return { ...a, win, lose }
    })
    .sort((a, b) => {
      if (a.games.length !== b.games.length) {
        return b.games.length - a.games.length
      }
      return b.win - a.win
    })
})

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
