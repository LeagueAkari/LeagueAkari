import { Friend } from '@shared/types/league-client/chat'
import { GameQueue } from '@shared/types/league-client/game-queues'
import { RecommendPositions } from '@shared/types/league-client/perks'
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'

export const useSelfHostedLcuDataStore = defineStore('shard:self-hosted-lcu-data-renderer', () => {
  const blueEssence = shallowRef<number | null>(null)
  const blueEssenceStale = shallowRef(false)

  const friends = shallowRef<Friend[]>([])
  const gameQueues = shallowRef<Record<number, GameQueue>>({})
  const recommendedChampionPositions = shallowRef<RecommendPositions | null>(null)

  const setBlueEssence = (balance: number | null) => {
    blueEssence.value = balance
    blueEssenceStale.value = false
  }

  return {
    blueEssence,
    blueEssenceStale,
    setBlueEssence,

    friends,
    gameQueues,
    recommendedChampionPositions
  }
})
