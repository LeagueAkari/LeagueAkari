<template>
  <CancellableStatus
    :cancel-label="
      agfs.settings.autoMatchmakingEnabled
        ? t('activity.header.stopAndDisable')
        : t('activity.header.stop')
    "
    :loading="cancelingSearch"
    @cancel="stopMatchmaking"
  >
    <template v-if="readout" #heading>
      <StatusValue class="font-semibold">{{ readout.value }}</StatusValue>
    </template>
    <template v-if="readout">
      <span class="opacity-65">
        <TranslationComponent :translation="readout.caption">
          <template #time
            ><StatusValue>{{ readout.time }}</StatusValue></template
          >
        </TranslationComponent>
      </span>
      <template v-if="readout.limit">
        <span aria-hidden="true" class="mx-1 opacity-65">·</span>
        <NButton
          text
          type="primary"
          size="tiny"
          @click="navigateToTarget('automation.gameflow.auto-matchmaking.rematch-fixed-duration')"
        >
          <span class="leading-tight">
            <TranslationComponent :translation="t('activity.header.queueLimit')">
              <template #time
                ><StatusValue>{{ readout.limit }}</StatusValue></template
              >
            </TranslationComponent>
          </span>
          <span class="sr-only"> · {{ t('settings.navigation.goToSettings') }}</span>
        </NButton>
      </template>
    </template>
  </CancellableStatus>
</template>

<script setup lang="ts">
import { formatSeconds as formatClock } from '@renderer-shared/components/match-card/utils/time'
import type { MainWindowTarget } from '@renderer-shared/components/settings-navigation/targets'
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useNavigateToTarget } from '@renderer-shared/composables/useNavigateToTarget'
import { useInstance } from '@renderer-shared/shards'
import { AutoGameflowRenderer } from '@renderer-shared/shards/auto-gameflow'
import { useAutoGameflowStore } from '@renderer-shared/shards/auto-gameflow/store'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { TranslationComponent, useTranslation } from 'i18next-vue'
import { NButton } from 'naive-ui'
import { computed, ref } from 'vue'

import CancellableStatus from './CancellableStatus.vue'
import StatusValue from './StatusValue.vue'

const { t } = useTranslation()
const navigateToTarget = useNavigateToTarget<MainWindowTarget>('main-window')
const componentName = useComponentName()
const logger = useInstance(LoggerRenderer)

const lc = useInstance(LeagueClientRenderer)
const lcs = useLeagueClientStore()
const agf = useInstance(AutoGameflowRenderer)
const agfs = useAutoGameflowStore()

const cancelingSearch = ref(false)

const readout = computed(() => {
  const search = lcs.matchmaking.search
  if (!search) {
    return
  }

  if (search.lowPriorityData?.penaltyTimeRemaining > 0) {
    return {
      value: formatClock(search.lowPriorityData.penaltyTimeRemaining),
      caption: t('activity.header.lowPriority'),
      time: formatClock(search.lowPriorityData.penaltyTime)
    }
  }

  const fixed = agfs.settings.autoMatchmakingRematchStrategy === 'fixed-duration'

  return {
    value: formatClock(search.timeInQueue),
    caption: t('activity.header.estimate'),
    time: formatClock(search.estimatedQueueTime),
    limit: fixed ? formatClock(agfs.settings.autoMatchmakingRematchFixedDuration) : undefined
  }
})

const stopMatchmaking = async () => {
  cancelingSearch.value = true

  try {
    await lc.api.lobby.deleteSearchMatch()
    await agf.setAutoMatchmakingEnabled(false)
  } catch (error) {
    logger.warn(componentName, 'Failed to stop matchmaking', error)
  } finally {
    cancelingSearch.value = false
  }
}
</script>
