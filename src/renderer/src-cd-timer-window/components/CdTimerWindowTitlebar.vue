<template>
  <div class="titlebar">
    <div
      v-if="as.isMacOS"
      class="h-full w-(--la-mac-titlebar-safe-left) shrink-0 [-webkit-app-region:no-drag]"
    />
    <div class="title-area">
      <span class="title">Timer</span>
    </div>
    <div class="traffic">
      <div class="traffic-button close" @click="handleClose">
        <NIcon><CloseIcon /></NIcon>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useInstance } from '@renderer-shared/shards'
import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import { WindowManagerRenderer } from '@renderer-shared/shards/window-manager'
import { Close as CloseIcon } from '@vicons/ionicons5'
import { NIcon } from 'naive-ui'

const wm = useInstance(WindowManagerRenderer)
const as = useAppCommonStore()

const handleClose = () => {
  return wm.cdTimerWindow.hide()
}
</script>

<style scoped>
.titlebar {
  display: flex;
  height: 20px;
  background-color: var(--la-cd-timer-accent);
  color: var(--la-cd-timer-caption);
  -webkit-app-region: drag;
}

.title-area {
  display: flex;
  align-items: center;
  height: 100%;
  flex: 1;
  transition: all 0.3s;
  padding: 4px 4px 2px 8px;
  box-sizing: border-box;

  .title {
    font-size: 12px;
  }
}

.traffic {
  height: 100%;
  display: flex;
  justify-content: flex-end;
  transition: all 0.3s ease;

  .traffic-button {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    width: 36px;
    font-size: 12px;
    transition: all 0.3s;
    -webkit-app-region: no-drag;

    &:active {
      filter: brightness(0.8);
    }
  }

  .traffic-button.close {
    &:hover {
      background-color: var(--la-window-controls-close-hover);
      color: #fff;
    }
  }
}
</style>
