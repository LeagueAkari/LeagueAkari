<template>
  <SettingsRow :label-description="description" :gap="16">
    <template #label>
      <span class="inline-flex items-center gap-1">
        <span :id="labelId">{{ label }}</span>
        <NTooltip v-if="targetId" :delay="0" :keep-alive-on-hover="false">
          <template #trigger>
            <NButton
              quaternary
              circle
              size="tiny"
              :aria-label="`${label} · ${t('settings.navigation.goToSettings')}`"
              @click="navigateToTarget(targetId)"
            >
              <template #icon><NIcon :component="ExternalLink" :size="14" /></template>
            </NButton>
          </template>
          {{ t('settings.navigation.goToSettings') }}
        </NTooltip>
      </span>
    </template>
    <slot :label-id="labelId" />
  </SettingsRow>
</template>

<script setup lang="ts">
import SettingsRow from '@renderer-shared/components/settings-navigation/SettingsRow.vue'
import type {
  MainWindowTarget,
  MainWindowTargetId
} from '@renderer-shared/components/settings-navigation/targets'
import { useNavigateToTarget } from '@renderer-shared/composables/useNavigateToTarget'
import { ExternalLink } from '@vicons/tabler'
import { useTranslation } from 'i18next-vue'
import { NButton, NIcon, NTooltip } from 'naive-ui'
import { useId } from 'vue'

defineProps<{
  label: string
  description: string
  targetId?: MainWindowTargetId
}>()

const { t } = useTranslation()
const labelId = useId()
const navigateToTarget = useNavigateToTarget<MainWindowTarget>('main-window')
</script>
