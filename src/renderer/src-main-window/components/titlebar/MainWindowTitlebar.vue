<template>
  <div
    ref="titlebar"
    class="app-titlebar"
    :class="{ 'should-show-bottom-border': shouldShowBottomBorder }"
  >
    <div class="shard-area">
      <Transition name="fade">
        <KeepAlive>
          <PlayerTabsTitle v-if="$route.name === 'player-tabs'" />
          <OngoingGameTitle
            v-else-if="$route.name === 'ongoing-game'"
            :compact="isCompactTitlebar"
          />
        </KeepAlive>
      </Transition>
    </div>

    <div class="divider" :class="{ invisible: !shouldShowDivider }" />
    <SearchButton :compact="isCompactTitlebar" />
    <AutomationStatus :compact="isCompactTitlebar" />
    <BackgroundTasks :compact="isCompactTitlebar" />
    <CommonButtons />

    <div class="w-1" v-if="as.isMacOS"></div>

    <!-- no duplicate traffic buttons on macOS xD -->
    <template v-if="!as.isMacOS">
      <div class="divider" />
      <TrafficButtons />
    </template>
  </div>
</template>

<script setup lang="ts">
import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useOngoingGameStore } from '@renderer-shared/shards/ongoing-game/store'
import { useElementSize } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'

import { usePlayerTabsStore } from '@main-window/shards/player-tabs/store'

import { AutomationStatus } from './automation-status'
import { BackgroundTasks } from './background-tasks'
import CommonButtons from './CommonButtons.vue'
import { SearchButton } from '../search-pane'
import OngoingGameTitle from './OngoingGameTitle.vue'
import PlayerTabsTitle from './player-tabs-title'
import TrafficButtons from './TrafficButtons.vue'

const route = useRoute()

const TITLEBAR_COMPACT_MAX_WIDTH = 920
// 与 TabbedPage 的 @5xl 侧栏断点保持一致。
const TABBED_PAGE_SIDEBAR_MIN_WIDTH = 1024

const titlebar = useTemplateRef('titlebar')
const { width: titlebarWidth } = useElementSize(titlebar, undefined, { box: 'border-box' })
const isCompactTitlebar = computed(
  () => titlebarWidth.value > 0 && titlebarWidth.value <= TITLEBAR_COMPACT_MAX_WIDTH
)

const lcs = useLeagueClientStore()
const ogs = useOngoingGameStore()
const pts = usePlayerTabsStore()
const as = useAppCommonStore()

const shouldShowDivider = computed(() => {
  switch (route.name) {
    case 'player-tabs':
      return lcs.isConnected && pts.tabs.length

    case 'ongoing-game':
      const isCsSpectateWait =
        lcs.champSelect.session &&
        lcs.champSelect.session.isSpectating &&
        Object.values(ogs.teams).flat().length === 0

      return ogs.queryStage.phase !== 'unavailable' && !isCsSpectateWait
    default:
      return false
  }
})

const shouldShowBottomBorder = computed(() => {
  switch (route.name) {
    case 'player-tabs':
      return lcs.isConnected && pts.tabs.length
    case 'ongoing-game':
      return ogs.queryStage.phase !== 'unavailable'
    case 'automation':
    case 'toolkit':
    case 'test':
      return titlebarWidth.value >= TABBED_PAGE_SIDEBAR_MIN_WIDTH
    default:
      return false
  }
})
</script>

<style scoped>
.app-titlebar {
  display: flex;
  position: relative;
  height: var(--la-titlebar-height);
  align-items: center;
  -webkit-app-region: drag;
  z-index: 1000000;

  &.should-show-bottom-border {
    border-bottom: 1px solid rgb(var(--la-card-border-rgb) / 14%);
  }
}

.shard-area {
  display: grid;
  height: 100%;
  width: 0;
  flex: 1;

  /* 切换页面时，进出场的标题共用同一格。 */
  > * {
    grid-area: 1 / 1;
    min-width: 0;
  }
}

.app-name {
  color: var(--la-color-text-primary);
  padding: 0 4px;
  font-family: 'Comfortaa', sans-serif;
  font-weight: bold;
  margin-left: 8px;
}

.divider {
  width: 1px;
  height: 40%;
  box-sizing: border-box;
  margin: 0 8px;
  background-color: rgb(var(--la-card-border-rgb) / 18%);

  &.invisible {
    visibility: hidden;
  }
}
</style>
