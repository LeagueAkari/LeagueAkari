<template>
  <div class="sidebar-fixed">
    <!-- respawn timer -->
    <RespawnTimerItem
      v-if="rts.settings.enabled && rts.info.isDead"
      :time-left="rts.info.timeLeft"
      :total-time="rts.info.totalTime"
      :is-collapsed="isCollapsed"
    />

    <!-- self update -->
    <UpdateStatusItem
      v-if="updateStatus"
      :status="updateStatus"
      :release="sus.releaseInfo"
      :update-progress-info="sus.updateProgressInfo"
      :is-collapsed="isCollapsed"
      @start="handleStartUpdate"
      @cancel="handleCancelUpdate"
      @restart="handleRestartUpdate"
    />

    <!-- connection hub -->
    <NPopover placement="right-end" ref="popover-connection" :duration="250">
      <template #trigger>
        <div ref="connection-item" class="menu-item menu-item-no-click">
          <div
            class="menu-item__inner"
            @click="lcs.summoner.me ? handleSummonerClick(lcs.summoner.me) : undefined"
          >
            <div class="menu-item__custom-icon" v-if="lcs.summoner.me">
              <NProgress
                class="menu-item__icon-n-progress"
                type="circle"
                :stroke-width="4"
                :percentage="
                  (lcs.summoner.me.xpSinceLastLevel / lcs.summoner.me.xpUntilNextLevel) * 100
                "
                :gap-degree="45"
              >
                <LcuImage
                  class="summoner-profile-icon"
                  :src="profileIconUri(lcs.summoner.me.profileIconId)"
                />
              </NProgress>
            </div>
            <NBadge
              v-else
              dot
              processing
              :offset="[-6, 8]"
              :show="!lcs.isInConnectionLoop && otherClients.length > 0"
            >
              <NIcon class="menu-item__icon"><PlugDisconnected20FilledIcon /></NIcon>
            </NBadge>
            <MarqueeText
              class="menu-item__label"
              :class="{
                'menu-item__label--not-connected': !lcs.isConnected && !lcs.isInConnectionLoop
              }"
              :playing="!isCollapsed && connectionHovered"
            >
              <StreamerModeMaskedText v-if="lcs.isConnected">
                <template #masked>{{ t('summoner', { ns: 'common' }) }}</template>
                <template v-if="lcs.summoner.me">
                  <span class="menu-item__label-game-name">{{ lcs.summoner.me.gameName }}</span>
                  <span class="menu-item__label-tag-line">#{{ lcs.summoner.me.tagLine }}</span>
                </template>
                <template v-else>{{ t('navigation.sidebar.status.unknown') }}</template>
              </StreamerModeMaskedText>
              <template v-else-if="lcs.isInConnectionLoop">
                {{ t('navigation.sidebar.status.inConnectionLoop') }}
              </template>
              <template v-else>
                {{ t('navigation.sidebar.status.notConnected') }}
              </template>
            </MarqueeText>
          </div>
        </div>
      </template>
      <ClientConnection ref="client-connection-body" />
    </NPopover>

    <!-- settings -->
    <NTooltip placement="right" :disabled="!isCollapsed">
      <template #trigger>
        <div ref="settings-item" class="menu-item" @click="() => openSettingsModal()">
          <div class="menu-item__inner">
            <NIcon class="menu-item__icon"><Settings28FilledIcon /></NIcon>
            <MarqueeText class="menu-item__label" :playing="!isCollapsed && settingsHovered">
              {{ t('navigation.sidebar.status.settings') }}
            </MarqueeText>
          </div>
        </div>
      </template>
      <span class="menu-item-popover">
        {{ t('navigation.sidebar.status.settings') }}
      </span>
    </NTooltip>
  </div>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import MarqueeText from '@renderer-shared/components/MarqueeText.vue'
import StreamerModeMaskedText from '@renderer-shared/components/StreamerModeMaskedText.vue'
import { useInstance } from '@renderer-shared/shards'
import { useLeagueClientUxStore } from '@renderer-shared/shards/league-client-ux/store'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { profileIconUri } from '@renderer-shared/shards/league-client/game-data-assets'
import { useRespawnTimerStore } from '@renderer-shared/shards/respawn-timer/store'
import { SelfUpdateRenderer } from '@renderer-shared/shards/self-update'
import { useSelfUpdateStore } from '@renderer-shared/shards/self-update/store'
import { WindowManagerRenderer } from '@renderer-shared/shards/window-manager'
import { useMainWindowStore } from '@renderer-shared/shards/window-manager/store'
import { SummonerInfo } from '@shared/types/league-client/summoner'
import {
  PlugDisconnected20Filled as PlugDisconnected20FilledIcon,
  Settings28Filled as Settings28FilledIcon
} from '@vicons/fluent'
import { useElementHover, useElementSize } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import { NBadge, NIcon, NPopover, NProgress, NTooltip, useNotification } from 'naive-ui'
import { computed, useTemplateRef, watch } from 'vue'

import { useMainWindowAppContext } from '@main-window/context'
import { PlayerTabsRenderer } from '@main-window/shards/player-tabs'

import ClientConnection from './ClientConnection.vue'
import { RespawnTimerItem } from './respawn-timer-item'
import { UpdateStatusItem, resolveUpdateStatusDisplay } from './update-status-item'

const { isCollapsed = false } = defineProps<{
  isCollapsed?: boolean
}>()

const { t } = useTranslation()

const connectionHovered = useElementHover(useTemplateRef<HTMLElement>('connection-item'))
const settingsHovered = useElementHover(useTemplateRef<HTMLElement>('settings-item'))

const lcs = useLeagueClientStore()
const lcuxs = useLeagueClientUxStore()
const rts = useRespawnTimerStore()
const mws = useMainWindowStore()
const sus = useSelfUpdateStore()

const pt = useInstance(PlayerTabsRenderer)
const su = useInstance(SelfUpdateRenderer)
const wm = useInstance(WindowManagerRenderer)

const updateStatus = computed(() =>
  resolveUpdateStatusDisplay(sus.releaseInfo, sus.updateProgressInfo, sus.settings.ignoreVersion)
)

const handleCancelUpdate = () => {
  void su.cancelUpdate()
}

const handleRestartUpdate = () => {
  wm.mainWindow.closeForce()
}

const handleStartUpdate = () => {
  if (import.meta.env.DEV) {
    void su.forceStartUpdate()
  } else {
    void su.startUpdate()
  }
}

const notification = useNotification()

watch(
  () => rts.info.isDead,
  (isDead, prevIsDead) => {
    if (!isDead && prevIsDead && mws.focus === 'focused') {
      notification.success({
        title: () => t('navigation.sidebar.status.respawned'),
        content: () => t('navigation.sidebar.status.respawnedContent'),
        duration: 4000
      })
    }
  }
)

const { navigateToTabByPuuid } = pt.useNavigateToTab()

const handleSummonerClick = (summoner: SummonerInfo) => {
  navigateToTabByPuuid(summoner.puuid)
}

const { openSettingsModal } = useMainWindowAppContext()

const otherClients = computed(() => {
  return lcuxs.launchedClients.filter((c) => c.pid !== lcs.auth?.pid)
})

const popoverEl = useTemplateRef('popover-connection')
const clientConnectionBody = useTemplateRef('client-connection-body')

const { height } = useElementSize(() => clientConnectionBody.value?.$el)
watch(
  () => height.value,
  () => {
    popoverEl.value?.syncPosition()
  }
)
</script>

<style scoped>
.sidebar-fixed {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-item {
  width: 100%;
  position: relative;
  padding: 0 var(--la-sidebar-icon-horizontal-padding);
  box-sizing: border-box;
  cursor: pointer;

  .menu-item__inner {
    display: flex;
    gap: 4px;
    width: 100%;
    position: relative;
    align-items: center;
    border-radius: 8px;
    transition: background-color 0.2s;
    box-sizing: border-box;
  }

  .menu-item__icon,
  .menu-item__custom-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--la-sidebar-icon-height);
    width: calc(var(--la-sidebar-width-collapsed) - var(--la-sidebar-icon-horizontal-padding) * 2);
    flex-shrink: 0;
  }

  .menu-item__icon {
    font-size: 16px;
    transition:
      color 0.2s,
      font-size 0.2s;

    .collapsed & {
      font-size: 20px;
    }
  }

  .menu-item__icon-n-progress {
    width: 24px;
    height: 24px;
    transition:
      width 0.2s,
      height 0.2s;

    .collapsed & {
      width: 28px;
      height: 28px;
    }

    .summoner-profile-icon {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      transition:
        width 0.2s,
        height 0.2s;
      max-width: none;

      .collapsed & {
        width: 24px;
        height: 24px;
      }
    }
  }

  .menu-item__label {
    flex: 1;
    font-size: 14px;
    transition:
      color 0.2s,
      opacity 0.2s;

    .collapsed & {
      opacity: 0;
    }

    .menu-item__label-game-name {
      font-weight: bold;
    }

    .menu-item__label-tag-line {
      font-size: 12px;
      margin-left: 4px;
      color: color-mix(in srgb, var(--la-color-foreground) 60%, transparent);
    }

    &.menu-item__label--not-connected {
      color: color-mix(in srgb, var(--la-color-foreground) 60%, transparent);
    }
  }

  &:hover {
    .menu-item__icon,
    .menu-item__label {
      color: var(--la-color-foreground);
    }

    .menu-item__inner {
      background-color: var(--la-sidebar-item-hover);
    }
  }

  &:not(.menu-item-no-click):active {
    .menu-item__icon,
    .menu-item__label {
      color: color-mix(in srgb, var(--la-color-foreground) 80%, transparent);
    }
  }

  .menu-item__icon,
  .menu-item__label {
    color: color-mix(in srgb, var(--la-color-foreground) 80%, transparent);
  }
}

.menu-item-popover {
  font-weight: bold;
  font-size: 14px;
}

.summoner-name {
  display: flex;
  align-items: flex-end;
  cursor: pointer;

  .game-name-line {
    font-size: 14px;
    font-weight: bold;
  }

  .tag-line {
    margin-left: 4px;
    font-size: 12px;
  }
}

.separator {
  margin: 8px 0;
  width: 100%;
  height: 1px;
}

.title-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: bold;
  margin-bottom: 12px;

  .icon {
    font-size: 16px;
  }
}

.client {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: 0.2s all ease;
  border-radius: 2px;
  padding: 4px 16px;

  &.connectable {
    cursor: pointer;
  }

  .region-name {
    font-size: 12px;
    font-weight: bold;
  }

  .pid {
    font-size: 10px;
  }

  &:not(:last-child) {
    margin-bottom: 4px;
  }

  .loading {
    position: absolute;
    right: 0px;
    bottom: 0px;
  }
}
</style>
