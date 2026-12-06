import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useChampionDataAutomationStore = defineStore(
  'shard:champion-data-automation-renderer',
  () => {
    const canAutoApplyRunes = ref(false)

    return { canAutoApplyRunes }
  }
)
