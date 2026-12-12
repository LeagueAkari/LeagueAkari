<template>
  <StatusStack v-if="countdownAt || lobbyHint || memberCount">
    <template v-if="countdownAt">
      <span role="timer" class="text-xs opacity-75">
        <TranslationComponent :translation="t('activity.header.autoQueueIn')">
          <template #time>
            <StatusValue>{{
              t('activity.lounge.operations.delay', { seconds: (timeLeft / 1000).toFixed(1) })
            }}</StatusValue>
          </template>
        </TranslationComponent>
      </span>
      <NButton secondary size="small" @click="cancelAutoQueue">
        {{ t('activity.header.cancelQueue') }}
      </NButton>
    </template>
    <span v-else-if="lobbyHint?.value" role="status" class="text-sm">
      <TranslationComponent :translation="lobbyHint.text">
        <template #value
          ><StatusValue :icon="lobbyHint.icon">{{ lobbyHint.value }}</StatusValue></template
        >
      </TranslationComponent>
    </span>
    <template v-else-if="lobbyHint">
      <span class="text-xs opacity-70">{{
        t('activity.lounge.operations.autoMatchmaking.label')
      }}</span>
      <span role="status" class="text-sm">{{ lobbyHint.text }}</span>
    </template>
    <StatusValue v-else :icon="PeopleOutline" class="text-sm opacity-70">
      {{ t('activity.lounge.operations.members', { count: memberCount }) }}
    </StatusValue>
  </StatusStack>
</template>

<script setup lang="ts">
import { formatSeconds as formatClock } from '@renderer-shared/components/match-card/utils/time'
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useTimeLeft } from '@renderer-shared/composables/useTimeLeft'
import { useInstance } from '@renderer-shared/shards'
import { AutoGameflowRenderer } from '@renderer-shared/shards/auto-gameflow'
import { useAutoGameflowStore } from '@renderer-shared/shards/auto-gameflow/store'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { PeopleOutline, TimerOutline } from '@vicons/ionicons5'
import { TranslationComponent, useTranslation } from 'i18next-vue'
import { NButton } from 'naive-ui'
import { computed } from 'vue'

import StatusStack from './StatusStack.vue'
import StatusValue from './StatusValue.vue'

const { t } = useTranslation()
const componentName = useComponentName()
const logger = useInstance(LoggerRenderer)

const lcs = useLeagueClientStore()
const agf = useInstance(AutoGameflowRenderer)
const agfs = useAutoGameflowStore()

const memberCount = computed(() => lcs.lobby.lobby?.members.length)
const countdownAt = computed(() => (agfs.willSearchMatch ? agfs.willSearchMatchAt : 0))
const { timeLeft } = useTimeLeft(countdownAt, null)

const lobbyHint = computed(() => {
  if (!agfs.settings.autoMatchmakingEnabled) {
    return
  }

  const penalty = Math.max(
    0,
    ...(lcs.matchmaking.search?.errors ?? []).map((e) => e.penaltyTimeRemaining)
  )
  if (penalty > 0) {
    return {
      text: t('activity.header.lobbyPenalty'),
      value: formatClock(penalty),
      icon: TimerOutline
    }
  }

  if (agfs.activityStartStatus === 'insufficient-members') {
    return {
      text: t('activity.header.waitingForMembers'),
      value: t('activity.lounge.operations.members', {
        count: agfs.settings.autoMatchmakingMinimumMembers
      }),
      icon: PeopleOutline
    }
  }

  if (agfs.activityStartStatus === 'waiting-for-invitees') {
    return { text: t('activity.header.waitingForInvitees') }
  }

  return null
})

const cancelAutoQueue = async () => {
  try {
    await agf.setAutoMatchmakingEnabled(false)
  } catch (error) {
    logger.warn(componentName, 'Failed to cancel automatic matchmaking', error)
  }
}
</script>
