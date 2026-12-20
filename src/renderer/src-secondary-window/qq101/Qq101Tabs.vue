<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Qq101TabBar
      :pages="state.pages.items"
      v-model:active-id="activeId"
      v-model:order="tabOrder"
      :loading="state.isLoading"
      @close="controller.pages.close($event)"
      @refresh="refreshPage"
    />
    <SectionRequestStatus
      v-if="managedPage && !managedPage.view && managedPage.modeChange.status === 'error'"
      class="flex-1"
      status="error"
      @retry="refreshPage(managedPage.id)"
    />
    <NEmpty
      v-else-if="managedPage && !managedPage.view"
      class="flex min-h-0 flex-1 items-center justify-center"
      :description="
        t(
          managedPage.currentGame?.unavailableReason
            ? `opgg.automation.status.${managedPage.currentGame.unavailableReason}`
            : 'opgg.automation.status.loading'
        )
      "
    />
    <Qq101RankingsTab
      v-show="state.pages.activeId === 'rankings'"
      :preferences="preferences"
      :loaded-preferences="state.loadedPreferences"
      :overview="state.overview"
      :patches="preferences.mode === 'aram_mayhem' ? state.mayhemPatches : state.patches"
      :item-type="state.itemType"
      :rarity="state.rarity"
      @update:rarity="controller.changeRarity($event)"
      @update:item-type="controller.changeItemType($event)"
      :loading="state.isLoading"
      :error="state.error"
      :classic-lanes="state.classicLanes"
      :pair-query="state.pairQuery"
      :board="state.board"
      @update:board="controller.changeBoard($event)"
      @change="controller.changePreferences($event)"
      @refresh="refreshPage('rankings')"
      @champion="(id, position) => controller.selectChampion(id, position)"
      @open="(kind, id) => controller.pages.openMayhem(kind, id, state.loadedPreferences!.patch!)"
      @query-pairs="controller.queryPairs($event)"
    />
    <Qq101Page
      v-for="page in contentPages"
      :key="page.id"
      :page-id="page.id"
      v-show="state.pages.activeId === page.id"
    />
  </div>
</template>
<script setup lang="ts">
import { NEmpty } from 'naive-ui'
import { useTranslation } from 'i18next-vue'

import { useChampionData } from '@secondary-window/context'
import { useChampionDataStore } from '@secondary-window/shards/champion-data/store'
import { computed } from 'vue'
import Qq101RankingsTab from './rankings-tab/Qq101RankingsTab.vue'
import Qq101Page from './Qq101Page.vue'
import Qq101TabBar from './Qq101TabBar.vue'
import SectionRequestStatus from './champion-tab/SectionRequestStatus.vue'

const { state, controller } = useChampionData().qq101
const store = useChampionDataStore()

const { t } = useTranslation()

const managedPage = computed(() =>
  state.pages.items.find((page) => page.currentGame && page.id === state.pages.activeId)
)

const activeId = computed({
  get: () => state.pages.activeId,
  set: (id: string) => controller.pages.activate(id)
})

const tabOrder = computed({
  get: () => ['rankings', ...state.pages.items.map((page) => page.id)],
  set: (ids: string[]) => controller.pages.reorder(ids.filter((id) => id !== 'rankings'))
})

// Keep mounted content stable: tab sorting must not reinsert page DOM.
const contentPages = computed(() =>
  state.pages.items.toSorted((first, second) => first.id.localeCompare(second.id))
)

const preferences = computed(() => state.requestedPreferences ?? store.settings.qq101Preferences)

const refreshPage = (id: string) => {
  if (id === 'rankings') {
    return controller.refresh()
  }

  return controller.pages.refresh(id)
}
</script>
