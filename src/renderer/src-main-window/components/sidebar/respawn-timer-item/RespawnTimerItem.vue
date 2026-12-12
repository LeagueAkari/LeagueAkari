<template>
  <NPopover placement="right-end" :duration="250" :disabled="!isCollapsed">
    <template #trigger>
      <div
        ref="item"
        class="respawn-timer-item"
        :class="{ 'respawn-timer-item--collapsed': isCollapsed }"
        :aria-label="detailLabel"
      >
        <span class="respawn-timer-item__inner">
          <span class="respawn-timer-item__icon-slot">
            <NProgress
              class="respawn-timer-item__progress"
              type="circle"
              :percentage="percentage"
              :stroke-width="5"
              :gap-offset-degree="180"
              :color="progressColor"
              :rail-color="progressRailColor"
            >
              <span class="respawn-timer-item__countdown">{{ countdown }}</span>
            </NProgress>
          </span>

          <MarqueeText class="respawn-timer-item__label" :playing="!isCollapsed && hovered">
            {{ detailLabel }}
          </MarqueeText>
        </span>
      </div>
    </template>

    <span class="respawn-timer-item__popover">{{ detailLabel }}</span>
  </NPopover>
</template>

<script setup lang="ts">
import MarqueeText from '@renderer-shared/components/MarqueeText.vue'
import { useElementHover } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import { NPopover, NProgress } from 'naive-ui'
import { computed, useTemplateRef } from 'vue'

const props = withDefaults(
  defineProps<{
    timeLeft: number
    totalTime: number
    isCollapsed?: boolean
  }>(),
  {
    isCollapsed: false
  }
)

const { t } = useTranslation()
const hovered = useElementHover(useTemplateRef<HTMLElement>('item'))

const normalizedTimeLeft = computed(() => Math.max(0, props.timeLeft))
const normalizedTotalTime = computed(() => Math.max(0, props.totalTime))

const percentage = computed(() => {
  if (normalizedTotalTime.value === 0) {
    return 0
  }

  return Math.min(100, (normalizedTimeLeft.value / normalizedTotalTime.value) * 100)
})

const countdown = computed(() => {
  if (normalizedTimeLeft.value > 99) {
    return '99+'
  }

  return normalizedTimeLeft.value.toFixed(0)
})

const detailLabel = computed(() =>
  t('navigation.sidebar.status.respawnTimer.detail', {
    seconds: normalizedTimeLeft.value.toFixed(0),
    totalSeconds: normalizedTotalTime.value.toFixed(0)
  })
)

const progressColor = 'var(--la-respawn-timer-progress)'
const progressRailColor = 'color-mix(in oklch, var(--la-respawn-timer-progress) 24%, transparent)'
</script>

<style scoped>
.respawn-timer-item {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 0 var(--la-sidebar-icon-horizontal-padding, 4px);
  color: var(--la-respawn-timer-progress);
  -webkit-app-region: no-drag;
}

.respawn-timer-item__inner {
  display: flex;
  position: relative;
  width: 100%;
  box-sizing: border-box;
  align-items: center;
  gap: 4px;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.respawn-timer-item__icon-slot {
  display: grid;
  width: calc(
    var(--la-sidebar-width-collapsed, 52px) - var(--la-sidebar-icon-horizontal-padding, 4px) * 2
  );
  height: var(--la-sidebar-icon-height, 36px);
  flex-shrink: 0;
  place-items: center;
}

.respawn-timer-item__progress {
  width: 22px;
  height: 22px;
  transition:
    width 0.2s,
    height 0.2s;
}

.respawn-timer-item__countdown {
  color: var(--la-respawn-timer-progress);
  font-size: 10px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.respawn-timer-item__label {
  flex: 1;
  color: color-mix(in srgb, var(--la-color-foreground) 80%, transparent);
  font-size: 14px;
  opacity: 1;
  transition:
    color 0.2s,
    opacity 0.2s;
}

.respawn-timer-item:hover .respawn-timer-item__inner {
  background-color: var(--la-sidebar-item-hover);
}

.respawn-timer-item:hover .respawn-timer-item__label {
  color: var(--la-color-foreground);
}

.respawn-timer-item__popover {
  color: color-mix(in srgb, var(--la-color-foreground) 80%, transparent);
  font-size: 14px;
  font-weight: 650;
}

.respawn-timer-item--collapsed .respawn-timer-item__progress {
  width: 24px;
  height: 24px;
}

.respawn-timer-item--collapsed .respawn-timer-item__label {
  opacity: 0;
}
</style>
