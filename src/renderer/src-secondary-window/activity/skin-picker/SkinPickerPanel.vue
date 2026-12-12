<template>
  <SkinPicker
    v-if="skins.length"
    :champion-name="championName"
    :skins="skins"
    :selected-id="selection?.selectedSkinId"
    :applying="isApplying"
    :disabled="!selection || selection.skinSelectionDisabled"
    @select="applySkin"
  />
</template>

<script setup lang="ts">
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import type { CarouselSkins } from '@shared/types/league-client/champ-select'
import type { ChampDetails } from '@shared/types/league-client/game-data'
import { useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'
import { computed, onMounted, ref, shallowReactive, shallowRef, watch } from 'vue'

import SkinPicker from './SkinPicker.vue'
import type { SkinOption } from './types'

const { t } = useTranslation()
const message = useMessage()
const componentName = useComponentName()

const lcs = useLeagueClientStore()
const lc = useInstance(LeagueClientRenderer)
const logger = useInstance(LoggerRenderer)

const carousel = shallowRef<CarouselSkins[]>()
const catalog = shallowReactive(new Map<number, ChampDetails>())
const isApplying = ref(false)

const championId = computed(() => carousel.value?.[0]?.championId ?? 0)
const details = computed(() => catalog.get(championId.value))
const selection = computed(() => {
  const info = lcs.champSelect.skinSelectorInfo
  return info?.selectedChampionId === championId.value ? info : null
})

const championName = computed(() => {
  if (details.value) {
    // Tencent's localized champion data puts the personal name in title.
    return lcs.auth?.region === 'TENCENT' ? details.value.title : details.value.name
  }

  return selection.value?.championName || lcs.gameData.champions[championId.value]?.name || ''
})

const skins = computed<SkinOption[]>(() => {
  const options: SkinOption[] = []

  for (const skin of carousel.value ?? []) {
    if (!skin.unlocked) {
      continue
    }

    const localized = details.value?.skins.find((item) => item.id === skin.id)
    const name = localized?.name || skin.name
    const chromas = skin.childSkins
      .filter((item) => item.unlocked && !item.disabled)
      .map((item) => {
        const fullName = localized?.chromas?.find((chroma) => chroma.id === item.id)?.name
        const shortName = fullName?.startsWith(name) ? fullName.slice(name.length).trim() : fullName

        return {
          id: item.id,
          name: shortName || item.shortName || item.name,
          image: item.chromaPreviewPath || item.tilePath,
          color: item.colors[0]
        }
      })

    if (!skin.disabled || chromas.length) {
      options.push({ id: skin.id, name, image: skin.tilePath, disabled: skin.disabled, chromas })
    }
  }

  return options
})

const applySkin = async (skinId: number) => {
  if (isApplying.value || !selection.value || selection.value.skinSelectionDisabled) {
    return
  }

  isApplying.value = true

  try {
    await lc.api.champSelect.setSkin(skinId)
    message.success(() => t('activity.skinSelection.success'))
  } catch (error) {
    logger.warn(componentName, 'Failed to set champion select skin', error)
    message.warning(() => t('activity.skinSelection.failed'))
  } finally {
    isApplying.value = false
  }
}

lc.onLcuEventVue<CarouselSkins[]>(
  '/lol-champ-select/v1/skin-carousel-skins',
  ({ eventType, data }) => {
    carousel.value = eventType === 'Delete' ? [] : data
  }
)

onMounted(async () => {
  // Opening the panel during champion select can miss the first carousel event.
  const selectedChampion =
    lcs.champSelect.skinSelectorInfo?.selectedChampionId || lcs.champSelect.currentChampion
  if (carousel.value || !selectedChampion) {
    return
  }

  try {
    const { data } = await lc.api.champSelect.getCarouselSkins()
    carousel.value ??= data
  } catch (error) {
    logger.warn(componentName, 'Failed to initialize skin carousel', error)
  }
})

watch(
  championId,
  async (id, _, onCleanup) => {
    if (!id || catalog.has(id)) {
      return
    }

    const controller = new AbortController()
    const { signal } = controller
    onCleanup(() => controller.abort())

    try {
      const champion = await lc.api.gameData.getChampDetails(id, { signal })
      if (!signal.aborted) {
        catalog.set(id, champion.data)
      }
    } catch (error) {
      if (!signal.aborted) {
        logger.warn(componentName, 'Failed to load localized skin names', error)
      }
    }
  },
  { immediate: true }
)
</script>
