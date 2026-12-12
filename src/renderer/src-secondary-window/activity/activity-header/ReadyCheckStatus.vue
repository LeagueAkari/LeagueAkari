<template>
  <StatusStack class="w-1/2">
    <template v-if="readyCheckState">
      <span v-if="readyCheckState === 'countdown'" role="timer" class="text-xs opacity-75">
        <TranslationComponent :translation="t('activity.header.autoAcceptIn')">
          <template #time>
            <StatusValue>{{
              t('activity.lounge.operations.delay', { seconds: (timeLeft / 1000).toFixed(1) })
            }}</StatusValue>
          </template>
        </TranslationComponent>
      </span>
      <span
        v-else
        role="status"
        class="flex items-center gap-1 text-xs whitespace-nowrap opacity-75"
      >
        <NIcon :component="readyCheckIcons[readyCheckState]" :size="14" aria-hidden="true" />
        {{ t(`activity.header.${readyCheckState}`) }}
      </span>
      <NButton
        v-if="readyCheckState === 'countdown'"
        secondary
        size="small"
        @click="cancelAutoAccept"
      >
        {{ t('activity.header.cancelAccept') }}
      </NButton>
      <div v-else class="flex flex-wrap justify-end gap-1.5">
        <NButton
          v-if="readyCheckState !== 'declined'"
          secondary
          size="small"
          @click="respond('decline')"
        >
          {{
            t(
              readyCheckState === 'accepted'
                ? 'activity.header.switchDecline'
                : 'activity.header.decline'
            )
          }}
        </NButton>
        <NButton
          v-if="readyCheckState !== 'accepted'"
          secondary
          :type="readyCheckState === 'pending' ? 'primary' : 'default'"
          size="small"
          @click="respond('accept')"
        >
          {{
            t(
              readyCheckState === 'declined'
                ? 'activity.header.switchAccept'
                : 'activity.header.accept'
            )
          }}
        </NButton>
      </div>
    </template>
  </StatusStack>
</template>

<script setup lang="ts">
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useTimeLeft } from '@renderer-shared/composables/useTimeLeft'
import { useInstance } from '@renderer-shared/shards'
import { AutoGameflowRenderer } from '@renderer-shared/shards/auto-gameflow'
import { useAutoGameflowStore } from '@renderer-shared/shards/auto-gameflow/store'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { CheckmarkCircleOutline, CloseCircleOutline, HelpCircleOutline } from '@vicons/ionicons5'
import { TranslationComponent, useTranslation } from 'i18next-vue'
import { NButton, NIcon } from 'naive-ui'
import { computed } from 'vue'

import StatusStack from './StatusStack.vue'
import StatusValue from './StatusValue.vue'

const { t } = useTranslation()
const componentName = useComponentName()
const logger = useInstance(LoggerRenderer)

const lc = useInstance(LeagueClientRenderer)
const lcs = useLeagueClientStore()
const agf = useInstance(AutoGameflowRenderer)
const agfs = useAutoGameflowStore()

const readyCheckIcons = {
  pending: HelpCircleOutline,
  accepted: CheckmarkCircleOutline,
  declined: CloseCircleOutline
}

const readyCheckState = computed(() => {
  const check = lcs.matchmaking.readyCheck
  if (check?.state !== 'InProgress') {
    return null
  }

  switch (check.playerResponse) {
    case 'Accepted':
      return 'accepted'
    case 'Declined':
      return 'declined'
    default:
      return agfs.willAcceptAt > 0 ? 'countdown' : 'pending'
  }
})

const { timeLeft } = useTimeLeft(
  () => (readyCheckState.value === 'countdown' ? agfs.willAcceptAt : 0),
  null
)

const respond = async (response: 'accept' | 'decline') => {
  try {
    await lc.api.matchmaking[response]()
  } catch (error) {
    logger.warn(componentName, `Failed to ${response} ready check`, error)
  }
}

const cancelAutoAccept = async () => {
  try {
    await agf.cancelAutoAccept()
  } catch (error) {
    logger.warn(componentName, 'Failed to cancel auto-accept', error)
  }
}
</script>
