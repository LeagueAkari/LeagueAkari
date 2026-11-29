<template>
  <div class="relative flex flex-col px-2 pt-1 pb-2">
    <div class="mb-1">
      <OpggTabToolbar
        :snapshot="snapshot"
        @activate="activatePage"
        @close="closePage"
        @close-others="closeOtherPages"
        @reorder="reorderPages"
        @refresh="refreshPage"
      />
      <OpggQueryFilters
        v-if="!managedPage?.currentGame?.unavailableReason"
        :query="pageState.query"
        :version="pageState.version"
        :versions="pageState.versions"
        :read-only="Boolean(managedPage)"
        @change="changeQuery"
      />
    </div>

    <NEmpty
      v-if="managedPage?.currentGame?.unavailableReason"
      class="flex min-h-0 flex-1 items-center justify-center"
      :description="t(`opgg.automation.status.${managedPage.currentGame.unavailableReason}`)"
    />
    <div v-else class="relative min-h-0 flex-1" :aria-busy="isLoading">
      <OpggRankingsTab
        v-show="currentTab === 'champions' && !showStatus"
        :champions="champions"
        :show-position="snapshot.overviewState.query.position === 'all'"
        :is-loading="snapshot.overviewState.status === 'loading'"
        class="h-full"
        @champion="openChampion"
      />
      <OpggChampionTab
        v-for="id in contentPageIds"
        :key="id"
        :page-id="id"
        v-show="activePage === id"
        class="h-full"
      />

      <Transition name="opgg-status" appear>
        <div
          v-if="showStatus"
          :key="pageState.status"
          class="absolute inset-0 z-10 flex items-center justify-center p-4"
          :class="{ 'is-loading': isLoading }"
        >
          <ChampionTabPlaceholder
            v-if="currentTab === 'champion' && championId && !isError"
            :champion-id="championId"
            :loading="isLoading"
            :description="t(isLoading ? 'opgg.view.loading' : 'opgg.view.notLoaded')"
          >
            <template #actions>
              <NButton v-if="isLoading" size="small" secondary @click="cancel">
                {{ t('opgg.champion.cancel') }}
              </NButton>
              <NButton v-else size="small" secondary @click="refresh">
                {{ t('opgg.filters.refresh') }}
              </NButton>
            </template>
          </ChampionTabPlaceholder>

          <div v-else class="flex max-w-full flex-col items-center gap-3 text-center" role="status">
            <template v-if="isLoading">
              <NSpin size="large" />
              <div class="text-sm text-black/65 dark:text-white/65">
                {{ t('opgg.view.loading') }}
              </div>
              <NButton size="small" secondary @click="cancel">
                {{ t('opgg.champion.cancel') }}
              </NButton>
            </template>
            <template v-else>
              <div class="text-sm text-black/65 dark:text-white/65">
                {{ t(isError ? 'opgg.view.loadFailed' : 'opgg.view.notLoaded') }}
              </div>
              <NButton size="small" secondary @click="refresh">
                {{ t(isError ? 'opgg.view.retry' : 'opgg.filters.refresh') }}
              </NButton>
            </template>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslation } from 'i18next-vue'
import ChampionTabPlaceholder from '@secondary-window/components/champion-tab/ChampionTabPlaceholder.vue'
import { NButton, NEmpty, NSpin, useMessage } from 'naive-ui'
import { computed } from 'vue'

import OpggChampionTab from './champion-tab/OpggChampionTab.vue'
import OpggRankingsTab from './OpggRankingsTab.vue'
import OpggTabToolbar from './OpggTabToolbar.vue'
import { useChampionData } from '@secondary-window/context'
import type {
  OpggChampionDataQueryUpdate,
  OpggChampionDataRow
} from '@shared/types/champion-data/opgg'
import OpggQueryFilters from './filters/OpggQueryFilters.vue'

const { state, controller } = useChampionData().opgg
const { t } = useTranslation()
const message = useMessage()

const snapshot = computed(() => state.snapshot)
const activePage = computed(() => snapshot.value.activePage)
const openedPages = computed(() => snapshot.value.openedPages)
const currentTab = computed(() => (activePage.value === null ? 'champions' : 'champion'))

const pageState = computed(() =>
  activePage.value === null ? snapshot.value.overviewState : snapshot.value.pages[activePage.value]
)
const managedPage = computed(() => {
  const page = activePage.value === null ? null : snapshot.value.pages[activePage.value]

  return page?.currentGame ? page : null
})

const championId = computed(() => pageState.value.query.championId)
const champion = computed(() =>
  activePage.value === null ? null : snapshot.value.pages[activePage.value].champion
)
const champions = computed(() => snapshot.value.overview)

const isLoading = computed(() => pageState.value.status === 'loading')
const isDataStale = computed(() => pageState.value.stale)
const isError = computed(() => pageState.value.status === 'error')

// Keep mounted content stable: tab sorting must not reinsert page DOM.
const contentPageIds = computed(() => openedPages.value.toSorted((first, second) => first - second))

const hasData = computed(() => {
  if (currentTab.value === 'champion') {
    return champion.value !== null
  }

  return champions.value !== null
})

const showStatus = computed(
  () =>
    !hasData.value ||
    isError.value ||
    isDataStale.value ||
    (isLoading.value && currentTab.value === 'champion')
)

const run = async (request: () => Promise<unknown>) => {
  try {
    await request()
  } catch (error) {
    message.error(String(error))
  }
}

const activatePage = (id: number | null) => run(() => controller.activate(id))

const closePage = (id: number) => run(() => controller.close(id))

const closeOtherPages = (id: number | null) =>
  run(async () => {
    for (const pageId of openedPages.value) {
      if (pageId !== id && !snapshot.value.pages[pageId].currentGame) {
        await controller.close(pageId)
      }
    }
  })

const reorderPages = (ids: number[]) => run(() => controller.reorder(ids))

const refreshPage = (id: number | null) => run(() => controller.refresh(id))

const refresh = () => refreshPage(activePage.value)

const cancel = () => controller.cancel(activePage.value)

const openChampion = (row: OpggChampionDataRow) =>
  run(() =>
    controller.open(row.championId, null, row.position ? { position: row.position } : undefined)
  )

const changeQuery = (query: OpggChampionDataQueryUpdate) =>
  run(() => controller.update(query, activePage.value))
</script>

<style scoped>
.opgg-status-enter-active {
  transition: opacity 180ms ease-out;
}

.opgg-status-enter-active.is-loading {
  transition-delay: 120ms;
}

.opgg-status-leave-active {
  pointer-events: none;
  transition: opacity 120ms ease-out;
}

.opgg-status-enter-from,
.opgg-status-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .opgg-status-enter-active,
  .opgg-status-leave-active {
    transition: none;
  }
}
</style>
