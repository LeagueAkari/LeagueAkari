import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useChampionData } from '@secondary-window/context'
import { buildQq101ItemSet } from '@secondary-window/shards/champion-data/qq101/item-set'
import type { Qq101DetailSectionKey } from '@secondary-window/shards/champion-data/qq101/types'
import { useChampionDataStore } from '@secondary-window/shards/champion-data/store'
import type { MayhemKind } from '@shared/data-adapter/qq101/mayhem'
import type { Qq101ChampionDataPreferences } from '@shared/types/champion-data'
import { isAbortError } from '@shared/utils/queue-keeper'
import { useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'
import { type InjectionKey, computed, inject, provide } from 'vue'

export type Qq101PageContext = ReturnType<typeof provideQq101Page>

export const Qq101PageContextKey: InjectionKey<Qq101PageContext> = Symbol('Qq101PageContext')

export function provideQq101Page(id: () => string) {
  const { qq101, commands } = useChampionData()
  const { state, controller } = qq101
  const client = useLeagueClientStore()
  const store = useChampionDataStore()
  const { t } = useTranslation()
  const message = useMessage()

  const pageId = computed(id)
  const pageState = computed(() => state.pages.items.find((page) => page.id === pageId.value)!)

  const patches = computed(() =>
    pageState.value.query?.mode === 'aram_mayhem' ? state.mayhemPatches : state.patches
  )
  const applying = computed(() => store.applying.runes)

  const importItemSet = computed(() => {
    const { view, modeChange } = pageState.value
    if (!view || modeChange.status === 'loading' || !store.sourceStates.qq101.canRequest) {
      return null
    }

    const plan = buildQq101ItemSet(view, client.gameData.championName(pageState.value.entityId), t)
    return plan && (() => commands.setItemSet(plan))
  })

  const openChampion = (championId: number) =>
    controller.selectChampion(championId, undefined, pageId.value)

  const openMayhem = async (kind: MayhemKind, id: number) => {
    const query = pageState.value.query
    if (query?.mode === 'aram_mayhem') {
      await controller.pages.openMayhem(kind, id, query.patch)
    }
  }

  const changeMode = (mode: 'ranked' | 'aram_mayhem') =>
    controller.pages.changeHeroMode(pageId.value, mode)

  const changePreferences = async (update: Partial<Qq101ChampionDataPreferences>) => {
    const page = pageState.value

    if (page.query?.mode === 'aram_mayhem' && update.patch) {
      return controller.pages.updateHero(pageId.value, { ...page.query, patch: update.patch })
    }

    if (page.query?.mode === 'ranked') {
      return controller.pages.updateHero(pageId.value, {
        ...page.query,
        patch: update.patch ?? page.query.patch,
        tier: update.tier ?? page.query.tier
      })
    }
  }

  const changePosition = async (position: string) => {
    const page = pageState.value

    if (page.query?.mode === 'ranked') {
      return controller.pages.updateHero(pageId.value, { ...page.query, position })
    }
  }

  const changeAugmentStage = (stage: number | 'all') =>
    controller.pages.changeAugmentStage(pageId.value, stage)

  const retry = (section: Qq101DetailSectionKey) => controller.pages.retry(pageId.value, section)

  const applyRunes = async (index: number) => {
    if (applying.value) {
      return
    }

    try {
      await controller.applyRunes(pageId.value, index)

      message.success(() => t('opgg.automation.status.applied'))
    } catch (error) {
      if (isAbortError(error)) {
        return
      }

      message.warning(() => t('opgg.view.setRunesFailedMessage', { reason: String(error) }))
    }
  }

  const context = {
    pageId,
    pageState,

    patches,
    applying,

    openChampion,
    openMayhem,
    changeMode,
    changePreferences,
    changePosition,
    changeAugmentStage,
    retry,
    applyRunes,
    importItemSet
  }

  provide(Qq101PageContextKey, context)

  return context
}

export function useQq101Page() {
  return inject(Qq101PageContextKey)!
}
