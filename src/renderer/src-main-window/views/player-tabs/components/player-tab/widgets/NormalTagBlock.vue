<template>
  <SettingsSection
    v-if="summoner?.privacy === 'PRIVATE'"
    :title="t('playerTabs.profilePrivacy.title')"
  >
    <div class="p-3 text-[13px] text-red-700 dark:text-red-300">
      {{ t('playerTabs.profilePrivacy.content') }}
    </div>
  </SettingsSection>

  <SettingsSection
    v-for="(tagInfo, index) of tags"
    :key="tagInfo.selfPuuid"
    :title="t('playerTabs.taggedStatus.title')"
  >
    <template #headerSuffix>
      <NButton
        v-if="!tagInfo.markedBySelf && cachedSummoners[tagInfo.selfPuuid]"
        text
        size="tiny"
        class="mr-2"
        @click="handleToSummoner(tagInfo.selfPuuid)"
      >
        <template #icon>
          <LcuImage
            class="rounded"
            :src="profileIconUri(cachedSummoners[tagInfo.selfPuuid].profileIconId)"
            :width="16"
            :height="16"
          />
        </template>
        <span class="max-w-28 truncate">
          <StreamerModeMaskedText>
            <template #masked>
              {{ maskedMarkerName(tagInfo.selfPuuid, index) }}
            </template>
            {{ cachedSummoners[tagInfo.selfPuuid].gameName }} #{{
              cachedSummoners[tagInfo.selfPuuid].tagLine
            }}
          </StreamerModeMaskedText>
        </span>
      </NButton>
      <NPopconfirm
        type="warning"
        :positive-button-props="{ type: 'warning', size: 'tiny' }"
        :negative-button-props="{ size: 'tiny' }"
        @positive-click="handleRemoveTag(tagInfo.puuid, tagInfo.selfPuuid)"
      >
        <template #trigger>
          <NButton tertiary size="tiny" type="warning">
            <template #icon><NIcon :size="14" :component="Delete20Regular" /></template>
            {{ t('playerTabs.taggedStatus.delete') }}
          </NButton>
        </template>
        {{ t('playerTabs.taggedStatus.deletePopconfirm') }}
      </NPopconfirm>
    </template>
    <NScrollbar class="max-h-25">
      <div class="text-la-fg/90 p-3 text-[13px] wrap-anywhere whitespace-pre-wrap">
        {{ masked(tagInfo.tag || '') }}
      </div>
    </NScrollbar>
  </SettingsSection>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import StreamerModeMaskedText from '@renderer-shared/components/StreamerModeMaskedText.vue'
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useStreamerModeMaskedText } from '@renderer-shared/composables/useStreamerModeMaskedText'
import { useSummonerFetch } from '@renderer-shared/composables/useSummonerFetch'
import { useInstance } from '@renderer-shared/shards'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { profileIconUri } from '@renderer-shared/shards/league-client/game-data-assets'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { Summoner } from '@shared/data-adapter/summoner'
import { Delete20Regular } from '@vicons/fluent'
import { useTranslation } from 'i18next-vue'
import { NButton, NIcon, NPopconfirm, NScrollbar, useMessage } from 'naive-ui'
import { computed, markRaw, ref, watch } from 'vue'

import { usePlayerTab } from '../context'
import { type PlayerTabDataSourceDecision, toLoadStatus } from '../data/source-selection'
import { useSummoner } from '../data/summoner'
import { useTags } from '../data/tags'

const { t } = useTranslation()

const lcs = useLeagueClientStore()

const message = useMessage()

const componentName = useComponentName()
const log = useInstance(LoggerRenderer)

const { preferredSource, isCrossRegion, sgpServerId, sgpApiStatus, navigateToSummonerByPuuid } =
  usePlayerTab()
const { summoner } = useSummoner()
const { tags, removeTag, loadTags } = useTags()
const { masked, summonerName: streamerSummonerName } = useStreamerModeMaskedText()

const handleToSummoner = (puuid: string) => {
  navigateToSummonerByPuuid(puuid, true)
}

const handleRemoveTag = async (puuid: string, selfPuuid: string) => {
  const success = await removeTag(puuid, selfPuuid)

  if (success) {
    message.success(() => t('playerTabs.profile.operationSuccessTitle'))
    await loadTags()
  } else {
    message.warning(() => t('playerTabs.profile.failedToLoadTitle'))
  }
}

const { getSummoners } = useSummonerFetch()

const cachedSummoners = ref<Record<string, Summoner>>({})

const maskedMarkerName = (puuid: string, index: number) => streamerSummonerName(puuid, index)

const dataSourceDecision = computed(() =>
  toLoadStatus({
    preferredSource: preferredSource.value,
    isCrossRegion: isCrossRegion.value,
    sgpApiStatus: sgpApiStatus.value
  })
)

const logDataSourceDecision = (decision: PlayerTabDataSourceDecision) => {
  if (decision.type === 'unavailable') {
    log.warn(
      componentName,
      `Cannot load tag marker summoner data: SGP API is unavailable for ${sgpServerId.value}`
    )
  } else if (decision.type === 'wait') {
    log.info(
      componentName,
      `Waiting for SGP API token readiness before loading tag marker summoner data from ${sgpServerId.value}`
    )
  } else if (decision.fallbackReason === 'sgp-api-unavailable') {
    log.warn(
      componentName,
      `Falling back to LCU tag marker summoner data: SGP API is unavailable for ${sgpServerId.value}`
    )
  }
}

watch(
  [tags, dataSourceDecision],
  async () => {
    const markerPuuids = tags.value
      .map((tag) => tag.selfPuuid)
      .filter((puuid) => puuid !== lcs.summoner.me?.puuid)

    cachedSummoners.value = {}

    if (markerPuuids.length === 0) {
      return
    }

    const decision = dataSourceDecision.value
    logDataSourceDecision(decision)

    if (decision.type !== 'load') {
      return
    }

    try {
      const summoners = await getSummoners(
        markerPuuids,
        decision.source,
        decision.source === 'sgp' ? sgpServerId.value : undefined
      )

      for (const summoner of summoners) {
        cachedSummoners.value[summoner.puuid] = markRaw(summoner)
      }
    } catch (error) {
      log.error(componentName, error)
    }
  },
  { immediate: true }
)
</script>
