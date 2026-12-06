<template>
  <CancellableStatus
    v-if="nextAction"
    :cancel-label="t('activity.champSelect.operations.temporarilyDisabled.label')"
    @cancel="pauseAutoSelect"
  >
    <template #heading>
      <span class="flex items-center gap-1.5 font-semibold">
        <ChampionIcon class="size-5 rounded-sm" :champion-id="nextAction.championId" />
        {{ resources.champions.name(nextAction.championId) }}
      </span>
    </template>

    <span role="timer" class="whitespace-nowrap opacity-75">
      <TranslationComponent :translation="t(`activity.header.pendingAction.${nextAction.kind}`)">
        <template #time>
          <StatusValue>{{
            t('activity.lounge.operations.delay', { seconds: (timeLeft / 1000).toFixed(1) })
          }}</StatusValue>
        </template>
      </TranslationComponent>
    </span>
  </CancellableStatus>
  <GameStatus v-else stage="champ-select" />
</template>

<script setup lang="ts">
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useTimeLeft } from '@renderer-shared/composables/useTimeLeft'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { useInstance } from '@renderer-shared/shards'
import { AutoSelectRenderer } from '@renderer-shared/shards/auto-select'
import { useAutoSelectStore } from '@renderer-shared/shards/auto-select/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { TranslationComponent, useTranslation } from 'i18next-vue'
import { computed } from 'vue'

import CancellableStatus from './CancellableStatus.vue'
import GameStatus from './GameStatus.vue'
import StatusValue from './StatusValue.vue'

interface PendingAction {
  kind: 'declare' | 'hover' | 'lock' | 'hover-ban' | 'ban' | 'bench' | 'accept' | 'decline'
  championId: number
  finishAt: number
}

const { t } = useTranslation()
const resources = useAkariResourceProvider()
const componentName = useComponentName()
const logger = useInstance(LoggerRenderer)

const autoSelect = useInstance(AutoSelectRenderer)
const store = useAutoSelectStore()

const nextAction = computed(() => {
  if (store.temporarilyDisabled) {
    return
  }

  const { delayedPick, delayedBan, delayedBenchSwap, delayedChampionSwap } = store
  const actions: PendingAction[] = []

  if (delayedPick) {
    const kind = delayedPick.isPickIntent ? 'declare' : delayedPick.completed ? 'lock' : 'hover'
    actions.push({ ...delayedPick, kind })
  }

  if (delayedBan) {
    actions.push({ ...delayedBan, kind: delayedBan.completed ? 'ban' : 'hover-ban' })
  }

  if (delayedBenchSwap) {
    actions.push({ ...delayedBenchSwap, kind: 'bench' })
  }

  if (delayedChampionSwap) {
    actions.push({
      kind: delayedChampionSwap.action,
      championId: delayedChampionSwap.requesterChampionId,
      finishAt: delayedChampionSwap.finishAt
    })
  }

  return actions.sort((a, b) => a.finishAt - b.finishAt).at(0)
})

const { timeLeft } = useTimeLeft(() => nextAction.value?.finishAt ?? 0, null)

const pauseAutoSelect = async () => {
  try {
    await autoSelect.setTemporarilyDisabled(true)
  } catch (error) {
    logger.warn(componentName, 'Failed to pause champion select automation', error)
  }
}
</script>
