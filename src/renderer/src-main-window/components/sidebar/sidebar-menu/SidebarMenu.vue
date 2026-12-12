<template>
  <div
    class="sidebar-menu"
    :class="{ 'rabi-test': currentActiveItem === 'test' }"
    ref="sidebar-menu"
  >
    <NTooltip v-for="item of showItems" :key="item.key" placement="right" :disabled="!isCollapsed">
      <template #trigger>
        <div
          class="menu-item"
          :data-key="item.key"
          @mouseenter="hoveredKey = item.key"
          @mouseleave="hoveredKey = undefined"
          @click="item.isDisabled ? undefined : handleMenuChange(item.key)"
          :class="{ active: currentActiveItem === item.key, disabled: item.isDisabled }"
        >
          <div class="menu-item__inner">
            <NBadge :show="!!item.inProgress" dot :offset="[-6, 8]">
              <component :is="item.icon" class="menu-item__icon" />
            </NBadge>
            <MarqueeText
              class="menu-item__label"
              :playing="!isCollapsed && hoveredKey === item.key"
            >
              {{ item.name }}
            </MarqueeText>
          </div>
        </div>
      </template>
      <span class="menu-item-popover">{{ item.name }}</span>
    </NTooltip>
    <svg class="indicator-rail" aria-hidden="true" focusable="false">
      <motion.path class="indicator-rail__shape" :d="renderedIndicatorPath" />
    </svg>
  </div>
</template>

<script setup lang="ts">
import MarqueeText from '@renderer-shared/components/MarqueeText.vue'
import { motion } from 'motion-v'
import { NBadge, NTooltip } from 'naive-ui'
import {
  Component as ComponentC,
  computed,
  onMounted,
  ref,
  useTemplateRef,
  watch,
  watchEffect
} from 'vue'

import { useSidebarIndicatorMotion } from './use-sidebar-indicator-motion'

const {
  defaultValue,
  items = [],
  isCollapsed = false
} = defineProps<{
  defaultValue?: string
  isCollapsed?: boolean
  items?: {
    key: string
    icon: ComponentC
    name: string
    show?: boolean
    inProgress?: boolean
    isDisabled?: boolean
  }[]
}>()

const showItems = computed(() => items.filter((item) => item.show !== false))
const currentActiveItem = defineModel<string>('current')
const hoveredKey = ref<string>()

watchEffect(() => {
  currentActiveItem.value = defaultValue
})

const sidebarMenu = useTemplateRef('sidebar-menu')
const { renderedIndicatorPath, setIndicatorTarget } = useSidebarIndicatorMotion()

const updateIndicatorTarget = (key?: string) => {
  if (!sidebarMenu.value) {
    return
  }

  const activeItem = key
    ? Array.from(sidebarMenu.value.querySelectorAll<HTMLElement>('.menu-item')).find(
        (item) => item.dataset.key === key
      )
    : sidebarMenu.value.querySelector<HTMLElement>('.menu-item.active')

  if (activeItem) {
    const { top: itemTop, height } = activeItem.getBoundingClientRect()
    const { top: sidebarTop } = sidebarMenu.value.getBoundingClientRect()

    const thatHeight = 0.5 * height
    setIndicatorTarget(itemTop - sidebarTop + (height - thatHeight) / 2, thatHeight)
  }
}

const handleMenuChange = (key: string) => {
  updateIndicatorTarget(key)
  currentActiveItem.value = key
}

onMounted(updateIndicatorTarget)

watch([() => currentActiveItem.value, showItems], () => updateIndicatorTarget(), {
  flush: 'post'
})
</script>

<style scoped>
.sidebar-menu {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;

  .indicator-rail {
    position: absolute;
    top: 0;
    left: calc(var(--la-sidebar-icon-horizontal-padding) - 2px);
    width: 8px;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  .indicator-rail__shape {
    fill: var(--la-sidebar-indicator);
    transition: fill 0.2s;
  }

  /*  dedicated for test page */
  &.rabi-test .indicator-rail__shape {
    fill: var(--la-sidebar-test-indicator);
    transition: none;
  }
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

  .menu-item__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--la-sidebar-icon-height);
    width: calc(var(--la-sidebar-width-collapsed) - var(--la-sidebar-icon-horizontal-padding) * 2);
    font-size: 16px;
    transition:
      color 0.2s,
      font-size 0.2s;
    flex-shrink: 0;

    .collapsed & {
      font-size: 20px;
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
  }

  &.disabled {
    cursor: not-allowed;
  }

  &:hover:not(.disabled) {
    .menu-item__icon,
    .menu-item__label {
      color: var(--la-color-foreground);
    }

    .menu-item__inner {
      background-color: var(--la-sidebar-item-hover);
    }
  }

  &:active:not(.disabled) {
    .menu-item__icon,
    .menu-item__label {
      color: color-mix(in srgb, var(--la-color-foreground) 80%, transparent);
    }
  }

  .menu-item__icon,
  .menu-item__label {
    color: color-mix(in srgb, var(--la-color-foreground) 60%, transparent);
  }

  &.disabled {
    .menu-item__icon,
    .menu-item__label {
      color: color-mix(in srgb, var(--la-color-foreground) 30%, transparent);
    }
  }

  &.active {
    .menu-item__icon,
    .menu-item__label {
      color: var(--la-color-foreground);
    }

    .menu-item__inner {
      background-color: var(--la-sidebar-item-active);
    }
  }
}

.menu-item-popover {
  font-weight: bold;
  font-size: 14px;
}
</style>
