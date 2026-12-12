<template>
  <SettingsSection :title="t('activity.quickActions')">
    <SettingsNavigationRow
      v-if="inChampSelect"
      v-slot="{ labelId }"
      :label="t('activity.champSelect.operations.temporarilyDisabled.label')"
      :description="t('activity.champSelect.operations.temporarilyDisabled.description')"
    >
      <NSwitch
        size="small"
        :aria-labelledby="labelId"
        :theme-overrides="{ railColorActive: theme.errorColor }"
        :value="autoSelectStore.temporarilyDisabled"
        @update:value="autoSelect.setTemporarilyDisabled($event)"
      />
    </SettingsNavigationRow>

    <SettingsNavigationRow
      v-slot="{ labelId }"
      target-id="automation.gameflow.auto-matchmaking.enabled"
      :label="t('automation.gameflow.sections.autoMatchmaking')"
      :description="t('automation.gameflow.autoMatchmakingEnabled.description')"
    >
      <NSwitch
        size="small"
        :aria-labelledby="labelId"
        :value="store.settings.autoMatchmakingEnabled"
        @update:value="gameflow.setAutoMatchmakingEnabled($event)"
      />
    </SettingsNavigationRow>

    <SettingsNavigationRow
      v-slot="{ labelId }"
      target-id="automation.gameflow.auto-matchmaking.minimum-members"
      :label="t('automation.gameflow.autoMatchmakingMinimumMembers.label')"
      :description="
        t('automation.gameflow.autoMatchmakingMinimumMembers.description', {
          members: store.settings.autoMatchmakingMinimumMembers
        })
      "
    >
      <NInputNumber
        class="w-25!"
        size="small"
        :input-props="{ 'aria-labelledby': labelId }"
        :min="1"
        :max="99"
        :value="store.settings.autoMatchmakingMinimumMembers"
        @update:value="gameflow.setAutoMatchmakingMinimumMembers($event ?? 1)"
      />
    </SettingsNavigationRow>

    <SettingsNavigationRow
      v-slot="{ labelId }"
      target-id="automation.gameflow.auto-matchmaking.wait-for-invitees"
      :label="t('automation.gameflow.autoMatchmakingWaitForInvitees.label')"
      :description="t('automation.gameflow.autoMatchmakingWaitForInvitees.description')"
    >
      <NSwitch
        size="small"
        :aria-labelledby="labelId"
        :value="store.settings.autoMatchmakingWaitForInvitees"
        @update:value="gameflow.setAutoMatchmakingWaitForInvitees($event)"
      />
    </SettingsNavigationRow>

    <SettingsNavigationRow
      v-slot="{ labelId }"
      target-id="automation.gameflow.auto-matchmaking.delay"
      :label="t('automation.gameflow.autoMatchmakingDelaySeconds.label')"
      :description="t('automation.gameflow.autoMatchmakingDelaySeconds.description')"
    >
      <NInputNumber
        class="w-25!"
        size="small"
        :input-props="{ 'aria-labelledby': labelId }"
        :min="0"
        :value="store.settings.autoMatchmakingDelaySeconds"
        @update:value="gameflow.setAutoMatchmakingDelaySeconds($event ?? 0)"
      />
    </SettingsNavigationRow>

    <SettingsNavigationRow
      v-slot="{ labelId }"
      target-id="automation.gameflow.ready-check.enabled"
      :label="t('automation.gameflow.sections.readyCheck')"
      :description="t('automation.gameflow.autoAcceptEnabled.description')"
    >
      <NSwitch
        size="small"
        :aria-labelledby="labelId"
        :value="store.settings.autoAcceptEnabled"
        @update:value="gameflow.setAutoAcceptEnabled($event)"
      />
    </SettingsNavigationRow>
  </SettingsSection>
</template>

<script setup lang="ts">
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import { useInstance } from '@renderer-shared/shards'
import { AutoGameflowRenderer } from '@renderer-shared/shards/auto-gameflow'
import { useAutoGameflowStore } from '@renderer-shared/shards/auto-gameflow/store'
import { AutoSelectRenderer } from '@renderer-shared/shards/auto-select'
import { useAutoSelectStore } from '@renderer-shared/shards/auto-select/store'
import SettingsNavigationRow from '@secondary-window/components/SettingsNavigationRow.vue'
import { useTranslation } from 'i18next-vue'
import { NInputNumber, NSwitch, useThemeVars } from 'naive-ui'

defineProps<{ inChampSelect: boolean }>()

const { t } = useTranslation()
const theme = useThemeVars()

const autoSelect = useInstance(AutoSelectRenderer)
const autoSelectStore = useAutoSelectStore()

const gameflow = useInstance(AutoGameflowRenderer)
const store = useAutoGameflowStore()
</script>
