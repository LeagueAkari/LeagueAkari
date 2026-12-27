<template>
  <div class="@container h-full">
    <div class="flex h-full flex-col @5xl:flex-row">
      <div class="border-la-line/10 shrink-0 border-b px-6 @5xl:hidden">
        <NTabs
          ref="tabBar"
          :value="currentTab"
          :theme-overrides="{ tabGapMediumBar: '18px' }"
          size="medium"
          @update:value="handleUserTabChange"
        >
          <NTab v-for="tab in tabs" :key="tab.key" :name="tab.key" :tab="tab.name">
            <div class="flex items-center gap-1">
              <NIcon class="text-base" :component="tab.icon" />
              <span class="font-bold">{{ tab.name }}</span>
            </div>
          </NTab>
        </NTabs>
      </div>

      <nav class="ml-2 hidden w-44 shrink-0 @5xl:block">
        <NScrollbar class="h-full">
          <div
            class="mx-2 mt-4 mb-2 flex flex-col gap-1 rounded-2xl bg-black/5 p-1.5 dark:bg-white/5"
          >
            <button
              v-for="tab in tabs"
              :key="tab.key"
              type="button"
              class="flex h-9 w-full cursor-pointer items-center gap-1.5 rounded-lg border-0 px-2 py-0 text-left font-[inherit] text-sm outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-(--la-sidebar-indicator) focus-visible:ring-inset"
              :class="
                currentTab === tab.key
                  ? 'text-la-fg bg-(--la-sidebar-item-active)'
                  : 'text-la-fg/60 hover:text-la-fg active:text-la-fg/80 bg-transparent hover:bg-(--la-sidebar-item-hover)'
              "
              :aria-current="currentTab === tab.key ? 'page' : undefined"
              @click="handleUserTabChange(tab.key)"
            >
              <NIcon class="shrink-0 text-base" :component="tab.icon" />
              <MarqueeText>{{ tab.name }}</MarqueeText>
            </button>
          </div>
        </NScrollbar>
      </nav>

      <div class="relative min-h-0 min-w-0 flex-1">
        <KeepAlive>
          <component :is="currentTabComponent" :key="currentTab" />
        </KeepAlive>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import type { TitlebarConfig } from './titlebar/context'

// 与上方 @5xl 侧栏断点保持一致
export const getTabbedPageTitlebarConfig: TitlebarConfig = ({ width }) => ({
  bottomDivider: width >= 1024,
  endSeparator: 'gap'
})
</script>

<script setup lang="ts">
import MarqueeText from '@renderer-shared/components/MarqueeText.vue'
import { useAkariNavigationStep } from '@renderer-shared/shards/akari-navigation'
import { useResizeObserver } from '@vueuse/core'
import { NIcon, NScrollbar, NTab, NTabs } from 'naive-ui'
import {
  Component as ComponentC,
  FunctionalComponent,
  computed,
  nextTick,
  onActivated,
  ref,
  useTemplateRef,
  watch
} from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { createMainPageNavigationStepKey } from '@main-window/routes/navigation-steps'

export interface TabConfig {
  key: string
  name: string
  icon: ComponentC | FunctionalComponent
  component: ComponentC
}

const props = defineProps<{
  tabs: TabConfig[]

  /**
   * 暂时强制要求路由必须提供 route name
   */
  routeName: string
  defaultTab?: string
}>()

const currentTab = ref(props.defaultTab ?? props.tabs[0]?.key ?? '')
const tabBar = useTemplateRef('tabBar')

const currentTabComponent = computed(() => {
  const tab = props.tabs.find((t) => t.key === currentTab.value)
  return tab?.component
})

const route = useRoute()
const router = useRouter()

type TabActivationSource = 'user' | 'route' | 'navigation'

const isKnownTab = (value: string) => props.tabs.some((tab) => tab.key === value)

const activateTab = async (value: string, source: TabActivationSource, signal?: AbortSignal) => {
  if (!isKnownTab(value)) {
    return false
  }

  if (currentTab.value !== value) {
    currentTab.value = value
    await nextTick()
  }

  if (
    source !== 'route' &&
    (route.name !== props.routeName || route.params.section !== value) &&
    !signal?.aborted
  ) {
    await router.replace({ name: props.routeName, params: { section: value } })
    await nextTick()
  }

  return true
}

const handleUserTabChange = (value: string) => {
  void activateTab(value, 'user')
}

// 横排导航隐藏时，NTabs 无法测量选中项的位置。
useResizeObserver(tabBar, ([entry]) => {
  if (entry.contentRect.width > 0) {
    tabBar.value?.syncBarPosition()
    tabBar.value?.scrollToCurrentTab()
  }
})

useAkariNavigationStep<string>({
  key: createMainPageNavigationStepKey(props.routeName),
  activate: async (payload, { signal }) => {
    const activated = await activateTab(payload, 'navigation', signal)
    if (!activated) {
      return { status: 'unavailable', reason: 'unknown-page-tab' }
    }
    return undefined
  }
})

onActivated(() => {
  const section = route.params.section
  if (route.name === props.routeName && typeof section === 'string' && isKnownTab(section)) {
    void activateTab(section, 'route')
    return
  }

  void activateTab(currentTab.value, 'navigation')
})

// route to section
watch(
  [() => route.name, () => route.params.section],
  ([name, section]) => {
    if (name !== props.routeName || typeof section !== 'string') {
      return
    }

    void activateTab(section, 'route')
  },
  { immediate: true }
)
</script>
