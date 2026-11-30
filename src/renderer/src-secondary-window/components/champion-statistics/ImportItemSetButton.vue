<template>
  <NTooltip v-if="action">
    <template #trigger>
      <span class="inline-flex">
        <NButton
          size="tiny"
          secondary
          :aria-label="t('secondaryWindow.itemSet.description')"
          :disabled="!client.isConnected || store.applying.items || disabled"
          :loading="store.applying.items"
          @click="importItems(action)"
        >
          <template #icon><NIcon :component="Add" /></template>
          {{ t('secondaryWindow.itemSet.import') }}
        </NButton>
      </span>
    </template>
    {{
      t(
        client.isConnected
          ? 'secondaryWindow.itemSet.description'
          : 'secondaryWindow.itemSet.connect'
      )
    }}
  </NTooltip>
</template>

<script setup lang="ts">
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useChampionDataStore } from '@secondary-window/shards/champion-data/store'
import { isAbortError } from '@shared/utils/queue-keeper'
import Add from '@vicons/ionicons5/es/Add'
import { useTranslation } from 'i18next-vue'
import { NButton, NIcon, NTooltip, useMessage } from 'naive-ui'

defineProps<{ action: (() => Promise<void>) | null; disabled?: boolean }>()

const { t } = useTranslation()
const client = useLeagueClientStore()
const store = useChampionDataStore()
const message = useMessage()

const importItems = async (action: () => Promise<void>) => {
  if (store.applying.items) {
    return
  }

  try {
    await action()
    message.success(() => t('secondaryWindow.itemSet.success'))
  } catch (error) {
    if (!isAbortError(error)) {
      message.warning(() => t('secondaryWindow.itemSet.failed', { reason: String(error) }))
    }
  }
}
</script>
