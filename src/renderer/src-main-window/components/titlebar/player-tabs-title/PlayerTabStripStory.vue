<template>
  <StoryPanel
    title="战绩页标签栏"
    description="战绩页标题栏组件。数据、关闭、刷新和定位均使用 Story 本地状态。"
  >
    <div class="mb-3 flex flex-wrap items-center gap-2">
      <NSelect
        v-model:value="locateTargetId"
        class="w-64"
        size="small"
        :options="tabOptions"
        placeholder="选择要定位的 tab"
      />
      <NButton size="small" :disabled="!locateTargetId" @click="locateSelectedTab">
        切换到标签
      </NButton>
      <NButton size="small" @click="toggleExpandingTab">切换加载状态</NButton>
      <NButton class="ml-auto" size="small" quaternary @click="reset">重置</NButton>
    </div>

    <div class="titlebar-frame">
      <PlayerTabStrip
        :tabs="tabs"
        :active-tab-id="activeTabId"
        @activate="activeTabId = $event"
        @close="closeTab"
        @refresh="refreshTab"
        @close-others="closeOtherTabs"
        @close-to-right="closeTabsToRight"
        @reorder="handleReorder"
      />
    </div>

    <div
      class="mt-2 flex min-w-0 items-center justify-between gap-3 text-[11px] text-black/45 dark:text-white/45"
    >
      <span class="truncate">{{ lastAction }}</span>
      <span class="shrink-0 [font-variant-numeric:tabular-nums]">
        当前：{{ activeTabId || '无' }} · {{ tabs.length }} 项
      </span>
    </div>
  </StoryPanel>
</template>

<script setup lang="ts">
import StoryPanel from '@renderer-shared/components/stories/StoryPanel.vue'
import { NButton, NSelect } from 'naive-ui'
import { computed, ref } from 'vue'

import PlayerTabStrip from './PlayerTabStrip.vue'
import type { PlayerTabStripItem } from './types'

const EXPANDING_TAB_ID = 'loading-expands-into-a-long-name'

const createFixtureTabs = (): PlayerTabStripItem[] => [
  {
    id: 'tab-home-11014142',
    gameName: '据点四号 (新)',
    tagLine: '11014142',
    profileIconId: 29,
    serverLabel: '艾欧尼亚'
  },
  {
    id: 'tab-champion-64',
    gameName: '秋刀鱼只会玩盲僧',
    tagLine: 'CN1',
    championId: 64,
    serverLabel: '艾欧尼亚'
  },
  {
    id: 'tab-profile-4666',
    gameName: 'Seraphine',
    tagLine: 'SGP',
    profileIconId: 4666,
    serverLabel: '峡谷之巅'
  },
  {
    id: EXPANDING_TAB_ID,
    loading: true,
    serverLabel: '艾欧尼亚'
  },
  {
    id: 'tab-champion-145',
    gameName: '虚空之女',
    tagLine: 'KDA',
    championId: 145,
    serverLabel: '艾欧尼亚'
  },
  {
    id: '5f3b9c8e-98a0-4efd-a1dd-unknown-player',
    serverLabel: '北美'
  },
  {
    id: 'tab-champion-202',
    gameName: '戏命师收藏家',
    tagLine: 'FOUR',
    championId: 202,
    serverLabel: '艾欧尼亚'
  },
  {
    id: 'tab-profile-5212',
    gameName: '今天也要好好打排位',
    tagLine: '2026',
    profileIconId: 5212,
    serverLabel: '峡谷之巅'
  },
  {
    id: 'tab-champion-81',
    gameName: '探险家',
    tagLine: 'EZ',
    championId: 81,
    serverLabel: '艾欧尼亚'
  },
  {
    id: 'tab-champion-22',
    gameName: '寒冰射手',
    tagLine: 'ARAM',
    championId: 22,
    serverLabel: '艾欧尼亚'
  },
  {
    id: 'tab-last-51',
    gameName: '皮城女警',
    tagLine: 'LAST',
    championId: 51,
    serverLabel: '艾欧尼亚'
  }
]

const tabs = ref(createFixtureTabs())
const activeTabId = ref<string | null>(tabs.value[0]?.id || null)
const locateTargetId = ref<string | null>(tabs.value[6]?.id || null)
const lastAction = ref('可拖动任意 tab；滚轮可横向浏览')

const tabOptions = computed(() =>
  tabs.value.map((tab, index) => ({
    label: `${index + 1}. ${tab.gameName || (tab.loading ? '加载中' : tab.id)}`,
    value: tab.id
  }))
)

const setExpandingTabState = (expanded: boolean) => {
  const tab = tabs.value.find((item) => item.id === EXPANDING_TAB_ID)

  if (!tab) {
    return
  }

  if (expanded) {
    tab.loading = false
    tab.gameName = '加载完成后突然变得很长的召唤师名称'
    tab.tagLine = '1500'
    tab.profileIconId = 5416
  } else {
    tab.loading = true
    tab.gameName = undefined
    tab.tagLine = undefined
    tab.profileIconId = undefined
  }
}

const toggleExpandingTab = () => {
  const tab = tabs.value.find((item) => item.id === EXPANDING_TAB_ID)
  const shouldExpand = Boolean(tab?.loading)

  setExpandingTabState(shouldExpand)
  lastAction.value = shouldExpand ? '已显示完整玩家名' : '正在加载玩家信息'
}

const locateSelectedTab = () => {
  if (!locateTargetId.value) {
    return
  }

  activeTabId.value = locateTargetId.value
  lastAction.value = `已切换到 ${locateTargetId.value}`
}

const closeTab = (id: string) => {
  const index = tabs.value.findIndex((tab) => tab.id === id)

  if (index < 0) {
    return
  }

  tabs.value.splice(index, 1)

  if (activeTabId.value === id) {
    activeTabId.value = tabs.value[Math.min(index, tabs.value.length - 1)]?.id || null
  }

  if (locateTargetId.value === id) {
    locateTargetId.value = activeTabId.value
  }

  lastAction.value = `已关闭 ${id}`
}

const closeOtherTabs = (id: string) => {
  const tab = tabs.value.find((item) => item.id === id)

  if (!tab) {
    return
  }

  tabs.value = [tab]
  activeTabId.value = id
  locateTargetId.value = id
  lastAction.value = `已关闭 ${id} 之外的页面`
}

const closeTabsToRight = (id: string) => {
  const index = tabs.value.findIndex((tab) => tab.id === id)

  if (index < 0) {
    return
  }

  const removedIds = new Set(tabs.value.slice(index + 1).map((tab) => tab.id))
  tabs.value = tabs.value.slice(0, index + 1)

  if (activeTabId.value && removedIds.has(activeTabId.value)) {
    activeTabId.value = id
  }

  if (locateTargetId.value && removedIds.has(locateTargetId.value)) {
    locateTargetId.value = id
  }

  lastAction.value = `已关闭 ${id} 右侧的页面`
}

const refreshTab = (id: string) => {
  lastAction.value = `触发刷新 ${id}`
}

const handleReorder = (order: string[]) => {
  const byId = new Map(tabs.value.map((tab) => [tab.id, tab]))
  tabs.value = order.map((id) => byId.get(id)!)
  lastAction.value = '已更新标签顺序'
}

const reset = () => {
  tabs.value = createFixtureTabs()
  activeTabId.value = tabs.value[0]?.id || null
  locateTargetId.value = tabs.value[6]?.id || null
  lastAction.value = '组件已重置'
}
</script>

<style scoped>
.titlebar-frame {
  --la-titlebar-height: 36px;

  width: 100%;
  min-width: 0;
  height: var(--la-titlebar-height);
  overflow: hidden;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  background-color: var(--la-background-color-primary);

  [data-theme='dark'] & {
    border-bottom-color: rgba(255, 255, 255, 0.1);
  }
}
</style>
