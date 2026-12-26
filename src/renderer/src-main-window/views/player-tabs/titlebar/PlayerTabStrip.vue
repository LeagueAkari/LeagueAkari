<template>
  <TabBar
    class="player-tab-strip w-full border-b-0 py-0"
    :items="tabItems"
    :order="order"
    :active-id="activeTabId ?? ''"
    @update:active-id="emit('activate', $event)"
    @update:order="emit('reorder', $event)"
    @close-shortcut="emit('close', $event)"
    @contextmenu="openContextMenu"
  >
    <template #icon="{ tab }">
      <NSpin v-if="players[tab.id]?.loading" :size="12" />
      <ChampionIcon
        v-else-if="players[tab.id]?.championId"
        class="size-3.5! rounded-sm"
        :stretched="false"
        :champion-id="players[tab.id].championId!"
      />
      <LcuImage
        v-else-if="players[tab.id]?.profileIconId !== undefined"
        class="size-3.5 rounded-sm"
        :src="profileIconUri(players[tab.id].profileIconId!)"
      />
      <span v-else class="size-3.5 rounded-sm bg-current/10" />
    </template>

    <template #text="{ tab }">
      <span v-if="players[tab.id]?.serverLabel" class="text-la-link mr-1 text-xs">
        {{ players[tab.id].serverLabel }}
      </span>
      {{ tab.name }}
      <span v-if="players[tab.id]?.tagLine" class="opacity-70">#{{ players[tab.id].tagLine }}</span>
    </template>
  </TabBar>

  <NDropdown
    placement="bottom-start"
    trigger="manual"
    :show="!!contextTab"
    :x="menu.x"
    :y="menu.y"
    :options="menuOptions"
    size="small"
    :theme-overrides="{ fontSizeSmall: '13px', optionHeightSmall: '26px' }"
    @clickoutside="handleClickOutside"
    @select="selectMenuAction"
  />
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import { TabBar, type TabBarItems, type TabBarTab } from '@renderer-shared/components/tab-bar'
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { profileIconUri } from '@renderer-shared/shards/league-client/game-data-assets'
import Close from '@vicons/ionicons5/es/Close'
import Refresh from '@vicons/ionicons5/es/Refresh'
import { useTranslation } from 'i18next-vue'
import { NDropdown, NIcon, NSpin } from 'naive-ui'
import type { DropdownOption } from 'naive-ui'
import { computed, h, onDeactivated, reactive } from 'vue'

import type { PlayerTabStripItem } from './types'

const {
  tabs,
  activeTabId,
  contextMenuOffsetY = 0
} = defineProps<{
  tabs: PlayerTabStripItem[]
  activeTabId: string | null
  contextMenuOffsetY?: number
}>()

const emit = defineEmits<{
  activate: [id: string]
  close: [id: string]
  refresh: [id: string]
  closeOthers: [id: string]
  closeToRight: [id: string]
  reorder: [order: string[]]
}>()

const { t } = useTranslation()
const players = computed(() => Object.fromEntries(tabs.map((tab) => [tab.id, tab])))
const order = computed(() => tabs.map((tab) => tab.id))

const tabItems = computed<TabBarItems>(() => {
  const items: Record<string, Omit<TabBarTab, 'id'>> = {}

  for (const tab of tabs) {
    items[tab.id] = {
      name:
        tab.gameName ||
        (tab.loading ? t('playerTabs.titlebar.loading') : `${tab.id.slice(0, 16)}…`),
      actions: [
        {
          id: 'close',
          kind: 'close',
          icon: Close,
          label: t('playerTabs.titlebar.close'),
          onClick: () => emit('close', tab.id)
        }
      ]
    }
  }

  return items
})

const menu = reactive({ id: '', x: 0, y: 0 })
const contextTab = computed(() => players.value[menu.id])

const menuOptions = computed<DropdownOption[]>(() => [
  {
    key: 'refresh',
    label: t('playerTabs.titlebar.refresh'),
    disabled: contextTab.value?.loading,
    icon: () => h(NIcon, null, { default: () => h(Refresh) })
  },
  { key: 'divider', type: 'divider' },
  {
    key: 'close',
    label: t('playerTabs.titlebar.close'),
    icon: () => h(NIcon, null, { default: () => h(Close) })
  },
  {
    key: 'close-others',
    label: t('playerTabs.titlebar.closeOthers'),
    disabled: tabs.length < 2
  },
  {
    key: 'close-to-the-right',
    label: t('playerTabs.titlebar.closeToTheRight'),
    disabled: menu.id === tabs.at(-1)?.id
  }
])

const openContextMenu = (event: MouseEvent, tab: TabBarTab) => {
  event.preventDefault()

  menu.id = tab.id
  menu.x = event.clientX
  menu.y = event.clientY - contextMenuOffsetY
}

const handleClickOutside = (event: MouseEvent) => {
  if (
    event.button === 2 &&
    event.target instanceof Element &&
    event.target.closest('.player-tab-strip [data-tab-id]')
  ) {
    return
  }

  menu.id = ''
}

onDeactivated(() => {
  menu.id = ''
})

const selectMenuAction = (key: string) => {
  const id = menu.id
  menu.id = ''

  switch (key) {
    case 'refresh':
      emit('refresh', id)
      break
    case 'close':
      emit('close', id)
      break
    case 'close-others':
      emit('closeOthers', id)
      break
    case 'close-to-the-right':
      emit('closeToRight', id)
      break
  }
}
</script>

<style scoped>
.player-tab-strip {
  -webkit-app-region: drag;
}

.player-tab-strip :deep(.tab-bar-item) {
  -webkit-app-region: no-drag;
}
</style>
