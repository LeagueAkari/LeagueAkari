<template>
  <AutomationStatusView :compact="compact" :items="automations" @select="handleNavigate" />
</template>

<script setup lang="ts">
import { useInstance } from '@renderer-shared/shards'
import { AkariNavigationRenderer } from '@renderer-shared/shards/akari-navigation'

import AutomationStatusView from './AutomationStatusView.vue'
import { useEnabledAutomations } from './use-enabled-automations'

defineProps<{ compact: boolean }>()

const navigation = useInstance(AkariNavigationRenderer)
const automations = useEnabledAutomations()

const handleNavigate = (id: string) => {
  const automation = automations.value.find((item) => item.id === id)
  if (!automation) {
    return
  }

  void navigation.requestNavigation(automation.address)
}
</script>
