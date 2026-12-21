<template>
  <div class="h-full w-full">
    <NScrollbar class="relative h-full max-w-full" ref="el">
      <div class="mx-auto flex max-w-200 flex-col gap-6 p-6">
        <SettingsSection
          setting-id="automation.gameflow.ready-check"
          :title="t('automation.gameflow.sections.readyCheck')"
          :footer="t('automation.gameflow.autoAcceptEnabled.footer')"
        >
          <SettingsRow
            setting-id="automation.gameflow.ready-check.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoAcceptEnabled.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoAcceptEnabled"
              @update:value="(val) => shard.setAutoAcceptEnabled(val)"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.ready-check.delay"
            :label="t('automation.gameflow.autoAcceptDelaySeconds.label')"
            :label-description="t('automation.gameflow.autoAcceptDelaySeconds.description')"
            :label-width="260"
          >
            <NInputNumber
              class="w-25!"
              :value="store.settings.autoAcceptDelaySeconds"
              @update:value="(value) => shard.setAutoAcceptDelaySeconds(value || 0)"
              :min="0"
              :max="10"
              size="small"
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          setting-id="automation.gameflow.auto-honor"
          :title="t('automation.gameflow.sections.autoHonor')"
        >
          <SettingsRow
            setting-id="automation.gameflow.auto-honor.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoHonorEnabled.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoHonorEnabled"
              @update:value="(val) => shard.setAutoHonorEnabled(val)"
              size="small"
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          setting-id="automation.gameflow.play-again"
          :title="t('automation.gameflow.sections.playAgain')"
        >
          <SettingsRow
            setting-id="automation.gameflow.play-again.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-width="260"
          >
            <template #labelDescription>
              <TranslationComponent
                :translation="t('automation.gameflow.playAgainEnabled.description.full')"
              >
                <template #autoHonor>
                  <NCheckbox
                    class="mx-0.5 text-[13px]"
                    size="small"
                    :checked="store.settings.autoHonorEnabled"
                    @update:checked="(val) => shard.setAutoHonorEnabled(val)"
                  >
                    {{ t('automation.gameflow.playAgainEnabled.description.part2') }}
                  </NCheckbox>
                </template>
              </TranslationComponent>
            </template>
            <NSwitch
              :value="store.settings.playAgainEnabled"
              @update:value="(val) => shard.setPlayAgainEnabled(val)"
              size="small"
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          setting-id="automation.gameflow.auto-matchmaking"
          :title="t('automation.gameflow.sections.autoMatchmaking')"
        >
          <SettingsRow
            setting-id="automation.gameflow.auto-matchmaking.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoMatchmakingEnabled.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoMatchmakingEnabled"
              @update:value="(val) => shard.setAutoMatchmakingEnabled(val)"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.auto-matchmaking.minimum-members"
            :label="t('automation.gameflow.autoMatchmakingMinimumMembers.label')"
            :label-description="
              t('automation.gameflow.autoMatchmakingMinimumMembers.description', {
                members: store.settings.autoMatchmakingMinimumMembers
              })
            "
            :label-width="260"
          >
            <NInputNumber
              class="w-25!"
              :value="store.settings.autoMatchmakingMinimumMembers"
              @update:value="(val) => shard.setAutoMatchmakingMinimumMembers(val || 1)"
              :min="1"
              :max="99"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.auto-matchmaking.delay"
            :label="t('automation.gameflow.autoMatchmakingDelaySeconds.label')"
            :label-description="t('automation.gameflow.autoMatchmakingDelaySeconds.description')"
            :label-width="260"
          >
            <NInputNumber
              class="w-25!"
              :value="store.settings.autoMatchmakingDelaySeconds"
              @update:value="(value) => shard.setAutoMatchmakingDelaySeconds(value || 0)"
              placeholder="秒"
              :min="0"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.auto-matchmaking.wait-for-invitees"
            :label="t('automation.gameflow.autoMatchmakingWaitForInvitees.label')"
            :label-description="t('automation.gameflow.autoMatchmakingWaitForInvitees.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoMatchmakingWaitForInvitees"
              @update:value="(val) => shard.setAutoMatchmakingWaitForInvitees(val)"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.auto-matchmaking.rematch-strategy"
            :label="t('automation.gameflow.autoMatchmakingRematchStrategy.label')"
            :label-description="t('automation.gameflow.autoMatchmakingRematchStrategy.description')"
            :label-width="260"
          >
            <NRadioGroup
              class="max-w-full"
              :value="store.settings.autoMatchmakingRematchStrategy"
              @update:value="(s) => shard.setAutoMatchmakingRematchStrategy(s)"
              size="small"
            >
              <NFlex :size="8" class="justify-end">
                <NRadio value="never">{{
                  t('automation.gameflow.autoMatchmakingRematchStrategy.options.never')
                }}</NRadio>
                <NRadio value="fixed-duration">{{
                  t('automation.gameflow.autoMatchmakingRematchStrategy.options.fixed-duration')
                }}</NRadio>
                <NRadio value="estimated-duration">{{
                  t('automation.gameflow.autoMatchmakingRematchStrategy.options.estimated-duration')
                }}</NRadio>
              </NFlex>
            </NRadioGroup>
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.auto-matchmaking.rematch-fixed-duration"
            :label="t('automation.gameflow.autoMatchmakingRematchFixedDuration.label')"
            :label-description="
              store.settings.autoMatchmakingRematchStrategy !== 'fixed-duration'
                ? t(
                    'automation.gameflow.autoMatchmakingRematchFixedDuration.description.no-fixed-duration'
                  )
                : t(
                    'automation.gameflow.autoMatchmakingRematchFixedDuration.description.fixed-duration'
                  )
            "
            :disabled="store.settings.autoMatchmakingRematchStrategy !== 'fixed-duration'"
            :label-width="260"
          >
            <NInputNumber
              :disabled="store.settings.autoMatchmakingRematchStrategy !== 'fixed-duration'"
              class="w-25!"
              :value="store.settings.autoMatchmakingRematchFixedDuration"
              @update:value="(value) => shard.setAutoMatchmakingRematchFixedDuration(value || 2)"
              :min="1"
              size="small"
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          setting-id="automation.gameflow.auto-reconnect"
          :title="t('automation.gameflow.sections.autoReconnect')"
        >
          <SettingsRow
            setting-id="automation.gameflow.auto-reconnect.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoReconnectEnabled.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoReconnectEnabled"
              @update:value="(val) => shard.setAutoReconnectEnabled(val)"
              size="small"
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          setting-id="automation.gameflow.leader"
          :title="t('automation.gameflow.sections.leader')"
        >
          <SettingsRow
            setting-id="automation.gameflow.leader.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoSkipLeaderEnabled.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoSkipLeaderEnabled"
              @update:value="(val) => shard.setAutoSkipLeaderEnabled(val)"
              size="small"
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          setting-id="automation.gameflow.invitations"
          :title="t('automation.gameflow.sections.invitations')"
        >
          <SettingsRow
            setting-id="automation.gameflow.invitations.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoHandleInvitationsEnabled.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoHandleInvitationsEnabled"
              @update:value="(val) => shard.setAutoHandleInvitationsEnabled(val)"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.invitations.reject-when-away"
            :label="t('automation.gameflow.rejectInvitationWhenAway.label')"
            :label-description="t('automation.gameflow.rejectInvitationWhenAway.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.rejectInvitationWhenAway"
              @update:value="(val) => shard.setRejectInvitationWhenAway(val)"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.invitations.strategies"
            :label="t('automation.gameflow.invitationHandlingStrategies.label')"
            :label-description="t('automation.gameflow.invitationHandlingStrategies.description')"
            :label-width="260"
            align="start"
          >
            <NFlex vertical align="flex-start" class="max-w-full">
              <table class="max-w-full table-auto border-separate border-spacing-0">
                <tbody>
                  <tr v-for="s of invitationStrategiesArray" :key="s.queueType">
                    <td
                      class="text-la-fg/80 dark:text-la-fg/90 max-w-40 truncate py-1 pr-4 text-[13px] font-bold"
                    >
                      {{ queueTypes[s.queueType]?.label || s.queueType }}
                    </td>
                    <td class="py-1">
                      <NRadioGroup
                        :value="s.strategy"
                        @update:value="(val) => handleChangeInvitationStrategy(s.queueType, val)"
                        size="small"
                      >
                        <NFlex :size="8">
                          <NRadio value="accept">{{
                            t('automation.gameflow.invitationHandlingStrategies.options.accept')
                          }}</NRadio>
                          <NRadio value="decline">{{
                            t('automation.gameflow.invitationHandlingStrategies.options.decline')
                          }}</NRadio>
                          <NRadio value="ignore">{{
                            t('automation.gameflow.invitationHandlingStrategies.options.ignore')
                          }}</NRadio>
                        </NFlex>
                      </NRadioGroup>
                    </td>
                  </tr>
                </tbody>
              </table>
              <NPopselect
                :options="queueTypeOptions"
                multiple
                trigger="click"
                :value="invitationStrategiesPopselectArray"
                @update:value="handleChangeInvitationStrategies"
              >
                <NButton size="tiny" type="primary">{{
                  t('automation.gameflow.invitationHandlingStrategies.button')
                }}</NButton>
              </NPopselect>
            </NFlex>
          </SettingsRow>
        </SettingsSection>

        <SettingsSection setting-id="automation.gameflow.aram-team-side">
          <template #header>
            <TooltipWithIcon>
              <span class="text-la-fg/80 dark:text-la-fg/90 text-sm leading-5 font-bold">
                {{ t('automation.gameflow.sections.aramTeamSide') }}
              </span>
              <template #tooltip>
                <div class="max-w-90 text-xs leading-relaxed font-normal">
                  <img
                    :src="aramTeamSideMessageImage"
                    :alt="t('automation.gameflow.autoSendARAMTeamSideEnabled.tooltipImageAlt')"
                    class="border-la-line/10 mb-2 aspect-1680/935 w-90 max-w-full rounded border object-cover"
                  />
                  <div>{{ t('automation.gameflow.autoSendARAMTeamSideEnabled.tooltipBody') }}</div>
                </div>
              </template>
            </TooltipWithIcon>
          </template>
          <SettingsRow
            setting-id="automation.gameflow.aram-team-side.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoSendARAMTeamSideEnabled.description')"
            :label-width="260"
          >
            <div class="flex flex-col items-end gap-2">
              <NSwitch
                :value="store.settings.autoSendARAMTeamSideEnabled"
                @update:value="(val) => shard.setAutoSendARAMTeamSideEnabled(val)"
                size="small"
              />
              <NCheckbox
                size="small"
                class="text-[13px]"
                :disabled="!store.settings.autoSendARAMTeamSideEnabled"
                :checked="store.settings.autoSendARAMTeamSideVisibleToTeam"
                @update:checked="(val) => shard.setAutoSendARAMTeamSideVisibleToTeam(val)"
              >
                {{ t('automation.gameflow.autoSendARAMTeamSideVisibleToTeam.checkboxLabel') }}
              </NCheckbox>
            </div>
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          setting-id="automation.gameflow.auto-position"
          :title="t('automation.gameflow.sections.autoPosition')"
        >
          <SettingsRow
            setting-id="automation.gameflow.auto-position.enabled"
            :label="t('automation.gameflow.common.enabled')"
            :label-description="t('automation.gameflow.autoSelectPositionEnabled.description')"
            :label-width="260"
          >
            <NSwitch
              :value="store.settings.autoSelectPositionEnabled"
              @update:value="(val) => shard.setAutoSelectPositionEnabled(val)"
              size="small"
            />
          </SettingsRow>
          <SettingsRow
            setting-id="automation.gameflow.auto-position.preferences"
            :label="t('automation.gameflow.autoPositionPreferences.label')"
            :label-description="t('automation.gameflow.autoPositionPreferences.description')"
            :disabled="!store.settings.autoSelectPositionEnabled"
            control-full-line
          >
            <div class="w-full">
              <div
                class="text-la-fg/60 border-la-line/10 grid grid-cols-[minmax(120px,1fr)_minmax(130px,160px)_minmax(130px,160px)] items-center gap-x-3 border-b pb-1.5 text-xs"
              >
                <div>{{ t('automation.gameflow.autoPositionPreferences.columns.queue') }}</div>
                <div>{{ t('automation.gameflow.autoPositionPreferences.columns.first') }}</div>
                <div>{{ t('automation.gameflow.autoPositionPreferences.columns.second') }}</div>
              </div>
              <div
                v-for="row of positionQueueRows"
                :key="row.queueKey"
                class="border-la-line/5 dark:border-la-line/10 grid grid-cols-[minmax(120px,1fr)_minmax(130px,160px)_minmax(130px,160px)] items-center gap-x-3 border-b py-2 last:border-b-0"
              >
                <NCheckbox
                  size="small"
                  class="text-[13px]"
                  :disabled="!store.settings.autoSelectPositionEnabled"
                  :checked="row.rule.enabled"
                  @update:checked="(val) => handleTogglePositionQueue(row.queueKey, val)"
                >
                  {{ row.label }}
                </NCheckbox>
                <NSelect
                  size="small"
                  :disabled="!store.settings.autoSelectPositionEnabled || !row.rule.enabled"
                  :value="row.rule.firstPreference"
                  :options="positionPreferenceOptions"
                  :render-label="renderPositionLabel"
                  @update:value="
                    (val) => handleChangePositionPreference(row.queueKey, 'firstPreference', val)
                  "
                />
                <NSelect
                  size="small"
                  :disabled="
                    !store.settings.autoSelectPositionEnabled ||
                    !row.rule.enabled ||
                    row.rule.firstPreference === 'FILL'
                  "
                  :value="row.rule.firstPreference === 'FILL' ? null : row.rule.secondPreference"
                  :placeholder="
                    row.rule.firstPreference === 'FILL'
                      ? t('automation.gameflow.autoPositionPreferences.secondNotNeeded')
                      : undefined
                  "
                  :options="positionPreferenceOptions"
                  :render-label="renderPositionLabel"
                  @update:value="
                    (val) => handleChangePositionPreference(row.queueKey, 'secondPreference', val)
                  "
                />
              </div>
            </div>
          </SettingsRow>
        </SettingsSection>
      </div>
    </NScrollbar>
  </div>
</template>

<script setup lang="ts">
import PositionIcon from '@renderer-shared/components/icons/position-icons/PositionIcon.vue'
import SettingsRow from '@renderer-shared/components/settings-navigation/SettingsRow.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import TooltipWithIcon from '@renderer-shared/components/TooltipWithIcon.vue'
import aramTeamSideMessageImage from '@renderer-shared/assets/automation/aram-team-side-message.webp'
import { useInstance } from '@renderer-shared/shards'
import { AutoGameflowRenderer } from '@renderer-shared/shards/auto-gameflow'
import { useAutoGameflowStore } from '@renderer-shared/shards/auto-gameflow/store'
import {
  LOBBY_POSITION_PREFERENCE_QUEUE_KEYS,
  LOBBY_POSITION_PREFERENCE_VALUES,
  type LobbyPositionPreference,
  type LobbyPositionPreferenceQueueKey,
  updateAutoPositionPreferencePair
} from '@shared/shards/auto-gameflow'
import { TranslationComponent, useTranslation } from 'i18next-vue'
import {
  NButton,
  NCheckbox,
  NFlex,
  NInputNumber,
  NPopselect,
  NRadio,
  NRadioGroup,
  NScrollbar,
  NSelect,
  NSwitch,
  type SelectOption
} from 'naive-ui'
import { computed, h } from 'vue'

const store = useAutoGameflowStore()
const shard = useInstance(AutoGameflowRenderer)

const invitationStrategiesPopselectArray = computed(() => {
  return Object.keys(store.settings.invitationHandlingStrategies)
})

const handleChangeInvitationStrategies = (value: string[]) => {
  const newStrategies: Record<string, string> = {}

  for (const strategy of value) {
    if (store.settings.invitationHandlingStrategies[strategy]) {
      newStrategies[strategy] = store.settings.invitationHandlingStrategies[strategy]
    } else {
      newStrategies[strategy] = 'ignore'
    }
  }

  shard.setInvitationHandlingStrategies(newStrategies)
}

const { t } = useTranslation()

const queueTypes = computed(() => {
  return {
    '<DEFAULT>': {
      label: t('automation.gameflow.invitationHandlingStrategies.queueTypes.default'),
      order: 0
    },
    RANKED_SOLO_5x5: {
      label: t('queueTypes.RANKED_SOLO_5x5', { ns: 'common' }),
      order: 100
    },
    RANKED_FLEX_SR: {
      label: t('queueTypes.RANKED_FLEX_SR', { ns: 'common' }),
      order: 110
    },
    NORMAL: {
      label: t('queueTypes.NORMAL', { ns: 'common' }),
      order: 200
    },
    ARAM_UNRANKED_5x5: {
      label: t('queueTypes.ARAM_UNRANKED_5x5', { ns: 'common' }),
      order: 300
    },
    KIWI: {
      label: t('queueTypes.KIWI', { ns: 'common' }),
      order: 310
    },
    CHERRY: {
      label: t('queueTypes.CHERRY', { ns: 'common' }),
      order: 400
    },
    URF: {
      label: t('queueTypes.URF', { ns: 'common' }),
      order: 500
    },
    NORMAL_TFT: {
      label: t('queueTypes.NORMAL_TFT', { ns: 'common' }),
      order: 600
    },
    RANKED_TFT: {
      label: t('queueTypes.RANKED_TFT', { ns: 'common' }),
      order: 610
    },
    RANKED_TFT_TURBO: {
      label: t('queueTypes.RANKED_TFT_TURBO', { ns: 'common' }),
      order: 620
    },
    RANKED_TFT_DOUBLE_UP: {
      label: t('queueTypes.RANKED_TFT_DOUBLE_UP', { ns: 'common' }),
      order: 630
    }
  }
})

const invitationStrategiesArray = computed(() => {
  return Object.entries(store.settings.invitationHandlingStrategies)
    .map(([queueType, strategy]) => {
      return {
        queueType,
        strategy
      }
    })
    .toSorted((a, b) => {
      const aQueueTypeOrder = queueTypes[a.queueType] ? queueTypes[a.queueType].order : 0
      const bQueueTypeOrder = queueTypes[b.queueType] ? queueTypes[b.queueType].order : 0

      return aQueueTypeOrder - bQueueTypeOrder
    })
})

const queueTypeOptions = computed(() => {
  return Object.keys(queueTypes.value)
    .map((key) => {
      return {
        value: key,
        label: queueTypes.value[key].label
      }
    })
    .toSorted((a, b) => {
      return queueTypes.value[a.value].order - queueTypes.value[b.value].order
    })
})

const handleChangeInvitationStrategy = (queueType: string, strategy: string) => {
  const newObj = { ...store.settings.invitationHandlingStrategies }
  newObj[queueType] = strategy
  shard.setInvitationHandlingStrategies(newObj)
}

const positionPreferenceOptions = computed<SelectOption[]>(() => {
  return LOBBY_POSITION_PREFERENCE_VALUES.map((position) => ({
    value: position,
    label:
      position === 'FILL'
        ? t('automation.gameflow.autoPositionPreferences.positions.FILL')
        : t(`positions.${position}`, { ns: 'common' })
  }))
})

const positionQueueRows = computed(() => {
  return LOBBY_POSITION_PREFERENCE_QUEUE_KEYS.map((queueKey) => {
    const label =
      queueKey === 'rankedSolo'
        ? t('queueTypes.RANKED_SOLO_5x5', { ns: 'common' })
        : queueKey === 'rankedFlex'
          ? t('queueTypes.RANKED_FLEX_SR', { ns: 'common' })
          : t('automation.gameflow.autoPositionPreferences.queues.normalDraft')

    return {
      queueKey,
      label,
      rule: store.settings.autoPositionPreferences[queueKey]
    }
  })
})

const renderPositionLabel = (option: SelectOption) => {
  const value = String(option.value)

  return h('div', { class: 'flex items-center gap-1.5' }, [
    h(PositionIcon, { position: value, class: 'shrink-0 text-sm' }),
    h('span', { class: 'truncate' }, String(option.label))
  ])
}

const handleTogglePositionQueue = (queueKey: LobbyPositionPreferenceQueueKey, enabled: boolean) => {
  const current = store.settings.autoPositionPreferences
  shard.setAutoPositionPreferences({
    ...current,
    [queueKey]: {
      ...current[queueKey],
      enabled
    }
  })
}

const handleChangePositionPreference = (
  queueKey: LobbyPositionPreferenceQueueKey,
  field: 'firstPreference' | 'secondPreference',
  value: LobbyPositionPreference | null
) => {
  if (!value) {
    return
  }

  const current = store.settings.autoPositionPreferences
  shard.setAutoPositionPreferences({
    ...current,
    [queueKey]: updateAutoPositionPreferencePair(current[queueKey], field, value)
  })
}
</script>
