<template>
  <div class="bg-la-tint/5 rounded px-4 py-2" v-if="items.length > 0">
    <div class="text-la-fg/95 dark:text-la-fg mb-3 text-base font-bold">
      {{ t('playerTabs.challenges.titleAssets') }}
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div class="flex flex-col" v-for="item of items" :key="item.id">
        <div class="text-la-fg/60 text-xs">{{ item.name }}</div>
        <div class="text-la-fg text-lg font-bold">{{ item.currentValue }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { PlayerChallenge } from '@shared/types/sgp/challenges-client'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

import {
  CHALLENGES_CHAMPIONS_ID,
  CHALLENGES_CHAMPION_SKINS_ID,
  CHALLENGES_CHROMA_SKINS_ID,
  CHALLENGES_EMOTES_ID,
  CHALLENGES_SUMMONER_ICONS_ID,
  CHALLENGES_WARD_SKINS_ID
} from '../constants'
import { useChallengesPlayerData } from '../data/challenges'

const { t } = useTranslation()

const { challengesPlayerData } = useChallengesPlayerData()

const challengeMap = computed(() => {
  if (!challengesPlayerData.value) {
    return {}
  }

  return challengesPlayerData.value.playerChallenges.reduce(
    (acc, cur) => {
      acc[cur.id] = cur
      return acc
    },
    {} as Record<number, PlayerChallenge>
  )
})

const items = computed(() => {
  return [
    [CHALLENGES_CHAMPIONS_ID, 'champions'],
    [CHALLENGES_CHAMPION_SKINS_ID, 'championSkins'],
    [CHALLENGES_CHROMA_SKINS_ID, 'chromaSkins'],
    [CHALLENGES_WARD_SKINS_ID, 'wardSkins'],
    [CHALLENGES_SUMMONER_ICONS_ID, 'summonerIcons'],
    [CHALLENGES_EMOTES_ID, 'emotes']
  ]
    .map(([id, nameKey]) => {
      const challenge = challengeMap.value[id]

      if (!challenge) return null

      return {
        id: challenge.id,
        currentValue: challenge.currentValue,
        name: t(`playerTabs.challenges.${nameKey}`)
      }
    })
    .filter((i) => i !== null)
})
</script>
