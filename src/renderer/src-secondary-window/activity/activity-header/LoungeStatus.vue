<template>
  <div
    class="flex shrink-0 items-center justify-end text-right text-sm"
    :class="
      readyCheckActive && !countdownAt
        ? 'gap-2 @max-[380px]:flex-col @max-[380px]:items-end @max-[380px]:gap-0'
        : 'gap-1'
    "
  >
    <template v-if="readyCheckActive && !countdownAt">
      <span
        v-if="accepted || declined"
        role="status"
        class="whitespace-nowrap"
        :class="accepted ? 'text-emerald-600 dark:text-emerald-400' : 'opacity-70'"
      >
        {{ accepted ? t('activity.header.accepted') : t('activity.header.declined') }}
      </span>
      <NButton
        v-if="!accepted"
        text
        :type="declined ? 'info' : 'primary'"
        size="small"
        @click="respond('accept')"
      >
        {{ declined ? t('activity.header.switchAccept') : t('activity.header.accept') }}
      </NButton>
      <NButton
        v-if="!declined"
        text
        :type="accepted ? 'info' : 'default'"
        size="small"
        @click="respond('decline')"
      >
        {{ accepted ? t('activity.header.switchDecline') : t('activity.header.decline') }}
      </NButton>
    </template>

    <template v-else-if="cancelLabel">
      <div v-if="readout" class="flex flex-col items-end tabular-nums">
        <span class="flex items-center gap-1 font-semibold">
          <NIcon v-if="phase === 'Matchmaking'" :size="14" aria-hidden="true"
            ><TimerOutline
          /></NIcon>
          {{ readout.value }}
        </span>
        <span class="text-xs opacity-65">{{ readout.caption }}</span>
      </div>
      <NTooltip :keep-alive-on-hover="false" :delay="0">
        <template #trigger>
          <NButton
            quaternary
            circle
            size="small"
            :aria-label="cancelLabel"
            :loading="cancelingSearch"
            @click="cancel"
          >
            <template #icon
              ><NIcon><Close /></NIcon
            ></template>
          </NButton>
        </template>
        {{ cancelLabel }}
      </NTooltip>
    </template>

    <span v-else-if="lobbyHint" class="text-xs opacity-70">{{ lobbyHint }}</span>
    <span v-else-if="phase === 'Lobby' && memberCount" class="flex items-center gap-1.5 opacity-70">
      <NIcon aria-hidden="true"><PeopleOutline /></NIcon>
      {{ t('activity.lounge.operations.members', { count: memberCount }) }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { formatSeconds as formatClock } from '@renderer-shared/components/match-card/utils/time'
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useTimeLeft } from '@renderer-shared/composables/useTimeLeft'
import { useInstance } from '@renderer-shared/shards'
import { AutoGameflowRenderer } from '@renderer-shared/shards/auto-gameflow'
import { useAutoGameflowStore } from '@renderer-shared/shards/auto-gameflow/store'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { Close, PeopleOutline, TimerOutline } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NButton, NIcon, NTooltip } from 'naive-ui'
import { computed, ref } from 'vue'

const { t } = useTranslation()
const componentName = useComponentName()
const logger = useInstance(LoggerRenderer)

const lc = useInstance(LeagueClientRenderer)
const lcs = useLeagueClientStore()
const agf = useInstance(AutoGameflowRenderer)
const agfs = useAutoGameflowStore()

const phase = computed(() => lcs.gameflow.phase)
const readyCheckActive = computed(
  () => phase.value === 'ReadyCheck' && lcs.matchmaking.readyCheck?.state === 'InProgress'
)
const accepted = computed(() => lcs.matchmaking.readyCheck?.playerResponse === 'Accepted')
const declined = computed(() => lcs.matchmaking.readyCheck?.playerResponse === 'Declined')
const memberCount = computed(() => lcs.lobby.lobby?.members.length)
const cancelingSearch = ref(false)

const countdownAt = computed(() => {
  if (readyCheckActive.value && !accepted.value && !declined.value && agfs.willAcceptAt > 0) {
    return agfs.willAcceptAt
  }

  if (phase.value === 'Lobby' && agfs.willSearchMatch) {
    return agfs.willSearchMatchAt
  }

  return 0
})

const { timeLeft } = useTimeLeft(countdownAt, null)

const readout = computed(() => {
  if (countdownAt.value) {
    return {
      value: t('activity.lounge.operations.delay', { seconds: (timeLeft.value / 1000).toFixed(1) }),
      caption:
        phase.value === 'ReadyCheck'
          ? t('activity.header.untilAccept')
          : t('activity.header.untilQueue')
    }
  }

  const search = lcs.matchmaking.search
  if (phase.value !== 'Matchmaking' || !search) {
    return
  }

  if (search.lowPriorityData?.penaltyTimeRemaining > 0) {
    return {
      value: formatClock(search.lowPriorityData.penaltyTimeRemaining),
      caption: t('activity.header.lowPriority', {
        total: formatClock(search.lowPriorityData.penaltyTime)
      })
    }
  }

  const estimate = formatClock(search.estimatedQueueTime)
  return {
    value: formatClock(search.timeInQueue),
    caption:
      agfs.settings.autoMatchmakingRematchStrategy === 'fixed-duration'
        ? t('activity.header.estimateWithLimit', {
            estimate,
            limit: formatClock(agfs.settings.autoMatchmakingRematchFixedDuration)
          })
        : t('activity.header.estimate', { estimate })
  }
})

const lobbyHint = computed(() => {
  if (phase.value !== 'Lobby' || !agfs.settings.autoMatchmakingEnabled) {
    return
  }

  const penalty = Math.max(
    0,
    ...(lcs.matchmaking.search?.errors ?? []).map((e) => e.penaltyTimeRemaining)
  )
  if (penalty > 0) {
    return t('activity.header.lobbyPenalty', { time: formatClock(penalty) })
  }

  if (agfs.activityStartStatus === 'insufficient-members') {
    return t('activity.header.waitingForMembers', {
      count: agfs.settings.autoMatchmakingMinimumMembers
    })
  }

  if (agfs.activityStartStatus === 'waiting-for-invitees') {
    return t('activity.header.waitingForInvitees')
  }

  return null
})

const cancelLabel = computed(() => {
  if (phase.value === 'Matchmaking') {
    return agfs.settings.autoMatchmakingEnabled
      ? t('activity.header.stopAndDisable')
      : t('activity.header.stop')
  }

  if (countdownAt.value) {
    return phase.value === 'ReadyCheck'
      ? t('activity.header.cancelAccept')
      : t('activity.header.cancelQueue')
  }

  return null
})

const respond = async (response: 'accept' | 'decline') => {
  try {
    await lc.api.matchmaking[response]()
  } catch (error) {
    logger.warn(componentName, `Failed to ${response} ready check`, error)
  }
}

const cancel = async () => {
  try {
    if (phase.value === 'Matchmaking') {
      cancelingSearch.value = true
      await lc.api.lobby.deleteSearchMatch()
      await agf.setAutoMatchmakingEnabled(false)
    } else if (phase.value === 'Lobby') {
      await agf.setAutoMatchmakingEnabled(false)
      await agf.cancelAutoMatchmaking()
    } else if (phase.value === 'ReadyCheck') {
      await agf.cancelAutoAccept()
    }
  } catch (error) {
    logger.warn(componentName, 'Failed to cancel matchmaking or its scheduled action', error)
  } finally {
    cancelingSearch.value = false
  }
}
</script>
