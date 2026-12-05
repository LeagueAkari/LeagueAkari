<template>
  <div class="flex shrink-0 items-center justify-end gap-2.5 text-right text-sm">
    <div v-if="value" class="flex flex-col items-end tabular-nums">
      <StatusValue class="font-semibold">{{ value }}</StatusValue>
      <span class="text-xs"><slot /></span>
    </div>
    <NTooltip :keep-alive-on-hover="false" :delay="0">
      <template #trigger>
        <NButton
          quaternary
          circle
          size="small"
          :aria-label="cancelLabel"
          :loading="loading"
          @click="emit('cancel')"
        >
          <template #icon
            ><NIcon><Close /></NIcon
          ></template>
        </NButton>
      </template>
      {{ cancelLabel }}
    </NTooltip>
  </div>
</template>

<script setup lang="ts">
import { Close } from '@vicons/ionicons5'
import { NButton, NIcon, NTooltip } from 'naive-ui'

import StatusValue from './StatusValue.vue'

defineProps<{
  value?: string
  cancelLabel: string
  loading?: boolean
}>()

const emit = defineEmits<{ cancel: [] }>()
</script>
