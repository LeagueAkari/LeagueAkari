<template>
  <div
    ref="titlebar"
    class="app-titlebar"
    :class="{ 'should-show-bottom-border': options.bottomDivider }"
  >
    <div ref="content" class="titlebar-content">
      <slot />
    </div>

    <div
      v-if="options.endSeparator !== 'none'"
      class="divider"
      :class="{ invisible: options.endSeparator !== 'divider' }"
    />
    <SearchButton :compact="compact" />
    <AutomationStatus :compact="compact" />
    <BackgroundTasks :compact="compact" />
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
import { useElementSize } from '@vueuse/core'
import { computed, readonly, useTemplateRef } from 'vue'

import { AutomationStatus } from './automation-status'
import { BackgroundTasks } from './background-tasks'
import CommonButtons from './CommonButtons.vue'
import { SearchButton } from '../search-pane'
import { type TitlebarConfig, provideTitlebarContext } from './context'
import TrafficButtons from './TrafficButtons.vue'

const props = defineProps<{ config: TitlebarConfig }>()

const TITLEBAR_COMPACT_MAX_WIDTH = 920
const as = useAppCommonStore()

const titlebar = useTemplateRef('titlebar')
const content = useTemplateRef('content')
const { width } = useElementSize(titlebar, undefined, { box: 'border-box' })
const { width: contentWidth } = useElementSize(content)
const compact = computed(() => width.value > 0 && width.value <= TITLEBAR_COMPACT_MAX_WIDTH)
const context = readonly({ width, contentWidth, compact })

provideTitlebarContext(context)

const options = computed(() => props.config(context))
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

.titlebar-content {
  height: 100%;
  min-width: 0;
  flex: 1;
  overflow: clip;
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
