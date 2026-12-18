<template>
  <div class="flex h-full min-h-0 w-full flex-col overflow-hidden">
    <!--
      三列两行网格：第 1 行为侧栏与主栏，第 2 行放置左下资产统计卡片与右下结算卡片。
      两块卡片同处第 2 行自动等高拉伸，顶边与底边横向对齐。
    -->
    <div
      class="box-border grid min-h-0 w-full flex-1 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[minmax(0,1fr)_9rem] gap-x-3 gap-y-2.5 overflow-hidden p-4"
    >
      <!-- 左侧边栏：控制与资产（第一行） -->
      <aside class="col-start-1 row-start-1 flex min-h-0 w-66 flex-col gap-2 overflow-hidden">
        <!-- 召唤师信息：px-3 与下方筛选下拉框保持同一水平内缩，头像与名称/Tagline 垂直居中 -->
        <div class="flex shrink-0 items-center px-3">
          <div class="relative size-16 shrink-0">
            <LcuImage
              class="size-full rounded"
              :src="lcs.summoner.me ? profileIconUri(lcs.summoner.me.profileIconId) : undefined"
            />
            <div
              v-if="lcs.summoner.me"
              class="absolute -bottom-1 left-0 rounded bg-black/75 px-1 py-0.5 text-[10px] text-white"
            >
              {{ lcs.summoner.me.summonerLevel }}
            </div>
          </div>

          <div class="ml-3 flex min-w-0 flex-col gap-1 self-center">
            <div v-if="lcs.summoner.me" class="flex min-w-0 items-center gap-2">
              <span
                class="truncate font-bold text-black dark:text-white"
                :class="lcs.summoner.me.gameName.length >= 16 ? 'text-sm' : 'text-xl'"
              >
                {{ lcs.summoner.me.gameName }}
              </span>
              <NIcon
                class="shrink-0 cursor-pointer text-black/50 transition-colors hover:text-black dark:text-white/60 dark:hover:text-white"
                :size="14"
                :title="t('sharedUi.copyableText.copy')"
                @click="copySummonerName"
              >
                <DoneSharp v-if="summonerCopied" />
                <Copy24Regular v-else />
              </NIcon>
            </div>
            <div v-if="lcs.summoner.me" class="text-sm text-gray-500 dark:text-gray-400">
              #{{ lcs.summoner.me.tagLine }}
            </div>
            <div v-else class="text-xs text-black/60 italic dark:text-white/70">
              {{ t('toolkit.aramTools.summoner.noData') }}
            </div>
          </div>
        </div>

        <div class="aram-left-scroll min-h-0 flex-1">
          <NScrollbar class="h-full">
            <div class="flex h-full min-h-full flex-col gap-2 pb-1">
              <!-- 英雄排序筛选 -->
              <SettingsSection class="shrink-0" :title="t('toolkit.aramTools.panel.sortDefault')">
                <div class="px-3 py-2.5">
                  <NSelect
                    v-model:value="sortMode"
                    size="small"
                    :options="sortOptions"
                    :placeholder="t('toolkit.aramTools.panel.sortByName')"
                  />
                </div>
              </SettingsSection>

              <!-- 英雄定位筛选 -->
              <SettingsSection class="shrink-0" :title="t('toolkit.aramTools.roleFilter.title')">
                <div class="px-3 py-2.5">
                  <NSelect
                    v-model:value="roleFilter"
                    size="small"
                    multiple
                    clearable
                    :options="roleOptions"
                    :placeholder="t('toolkit.aramTools.roleFilter.all')"
                  />
                </div>
              </SettingsSection>

              <!-- 价格定位筛选 -->
              <SettingsSection class="shrink-0" :title="t('toolkit.aramTools.priceFilter.title')">
                <div class="px-3 py-2.5">
                  <NSelect
                    v-model:value="priceFilter"
                    size="small"
                    multiple
                    clearable
                    :disabled="!lcs.isConnected"
                    :options="priceTierOptions"
                    :placeholder="t('toolkit.aramTools.priceFilter.all')"
                  />
                </div>
              </SettingsSection>

              <!-- 预设目录 -->
              <SettingsSection class="shrink-0" :title="t('toolkit.aramTools.presetList.title')">
                <div class="px-3 py-2.5">
                  <NSelect
                    size="small"
                    :value="state.activePresetId"
                    :options="presetOptions"
                    :placeholder="t('toolkit.aramTools.presets.namePlaceholder')"
                    @update:value="setActivePreset"
                  />
                </div>
              </SettingsSection>

              <!-- 预设管理 -->
              <SettingsSection class="shrink-0" :title="t('toolkit.aramTools.presets.title')">
                <div class="flex flex-col gap-2 px-3 py-2.5">
                  <NInput
                    size="small"
                    :value="activePreset?.name ?? ''"
                    :placeholder="t('toolkit.aramTools.presets.namePlaceholder')"
                    @update:value="onRenamePreset"
                  />
                  <div class="flex gap-2">
                    <NButton size="small" secondary class="flex-1" @click="onCreatePreset">
                      {{ t('toolkit.aramTools.presets.create') }}
                    </NButton>
                    <NButton
                      size="small"
                      type="error"
                      secondary
                      class="flex-1"
                      :disabled="!activePreset"
                      @click="onRemovePreset"
                    >
                      {{ t('toolkit.aramTools.presets.remove') }}
                    </NButton>
                  </div>
                  <div class="flex gap-2">
                    <NButton
                      size="small"
                      secondary
                      class="flex-1"
                      :disabled="!activePreset"
                      @click="onSaveSelectionToPreset"
                    >
                      {{ t('toolkit.aramTools.presets.saveSelection') }}
                    </NButton>
                    <NButton
                      size="small"
                      secondary
                      class="flex-1"
                      :disabled="!activePreset"
                      @click="onLoadPresetSelection"
                    >
                      {{ t('toolkit.aramTools.presets.loadSelection') }}
                    </NButton>
                  </div>
                </div>
              </SettingsSection>
            </div>
          </NScrollbar>
        </div>
      </aside>

      <!-- 左下：资产统计卡片（与右下结算卡片同处网格第 2 行，顶边对齐，紧凑高度；按钮在上、文字在下） -->
      <div
        class="col-start-1 row-start-2 flex flex-col justify-between gap-2 rounded-lg border border-black/10 bg-black/5 px-3 py-3 dark:border-white/10 dark:bg-white/5"
      >
        <NButton
          size="small"
          secondary
          block
          :loading="isRefreshing"
          :disabled="!lcs.isConnected"
          @click="onRefresh"
        >
          {{ t('toolkit.aramTools.assets.refresh') }}
        </NButton>
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between text-xs text-black/70 dark:text-white/80">
            <span>{{ t('toolkit.aramTools.assets.owned') }}</span>
            <span>{{ t('toolkit.aramTools.assets.count', { n: ownedCount }) }}</span>
          </div>
          <div class="flex items-center justify-between text-xs text-black/70 dark:text-white/80">
            <span>{{ t('toolkit.aramTools.assets.unowned') }}</span>
            <span>{{ t('toolkit.aramTools.assets.count', { n: unownedCount }) }}</span>
          </div>
          <div class="text-xs font-bold text-orange-500">
            {{ t('toolkit.aramTools.assets.balance', { n: blueEssence.toLocaleString() }) }}
          </div>
        </div>
      </div>

      <!-- 中间主栏：英雄面板（第一行，下方新增插件状态与购买进度日志两张卡片） -->
      <main class="col-start-2 row-start-1 flex min-h-0 min-w-0 flex-col gap-2 overflow-hidden">
        <div class="flex min-h-7 shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1.5">
          <span class="shrink-0 text-sm font-bold text-black/80 dark:text-white/90">
            {{ t('toolkit.aramTools.panel.title') }}
          </span>
          <span class="shrink-0 text-xs text-black/50 dark:text-white/50">
            {{
              t('toolkit.aramTools.panel.summary', {
                total: champions.length,
                selected: selectedIds.size,
                purchasable: selectedUnowned.length
              })
            }}
          </span>

          <div class="ml-auto flex flex-wrap items-center gap-1.5">
            <NCheckbox v-model:checked="showRiftFree" size="small">
              {{ t('toolkit.aramTools.panel.showRiftFree') }}
            </NCheckbox>
            <NCheckbox v-model:checked="showAramFree" size="small">
              {{ t('toolkit.aramTools.panel.showAramFree') }}
            </NCheckbox>
            <NCheckbox v-model:checked="showOwned" size="small">
              {{ t('toolkit.aramTools.panel.showOwned') }}
            </NCheckbox>
            <NButton size="small" secondary :disabled="!lcs.isConnected" @click="selectAllVisible">
              {{ t('toolkit.aramTools.panel.selectAll') }}
            </NButton>
            <NButton size="small" secondary :disabled="!selectedIds.size" @click="clearSelection">
              {{ t('toolkit.aramTools.panel.clearSelection') }}
            </NButton>
          </div>
        </div>

        <NAlert v-if="!lcs.isConnected" type="warning" :show-icon="true" class="shrink-0">
          {{ t('toolkit.aramTools.notConnected') }}
        </NAlert>

        <NScrollbar class="min-h-0 flex-1 rounded-lg bg-black/5 dark:bg-white/5">
          <AramHeroGrid
            :champions="sortedChampions"
            :owned-ids="ownedIds"
            :aram-free-ids="aramWeekFreeIds"
            :rift-free-ids="riftFreeIds"
            :selected-ids="selectedIds"
            :price-map="priceMap"
            :disabled="!lcs.isConnected"
            @toggle="toggleChampion"
          />
        </NScrollbar>
      </main>

      <!-- 中下：插件状态与购买进度日志（与左下/右下卡片同处网格第 2 行，顶边底边严格对齐） -->
      <div class="col-start-2 row-start-2 flex min-h-0 min-w-0 gap-3">
        <!-- 左：插件状态 & 购买总进度（状态文案在上，进度条在下） -->
        <div
          class="flex min-h-0 flex-[4] flex-col justify-between gap-2 rounded-lg border border-black/10 bg-black/5 px-3 py-3 dark:border-white/10 dark:bg-white/5"
        >
          <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-bold text-black/80 dark:text-white/90">
                {{ t('toolkit.aramTools.pluginStatus.title') }}
              </div>
              <NButton
                v-if="isPurchasing"
                size="tiny"
                type="warning"
                secondary
                @click="cancelPurchase"
              >
                {{ t('toolkit.aramTools.pluginStatus.stop') }}
              </NButton>
            </div>
            <div
              class="text-xs"
              :class="isPurchasing ? 'text-orange-500' : 'text-black/70 dark:text-white/80'"
            >
              {{
                !isPurchasing
                  ? t('toolkit.aramTools.pluginStatus.ready')
                  : batchProgress
                    ? t('toolkit.aramTools.pluginStatus.batching', {
                        index: batchProgress.index,
                        total: batchProgress.total,
                        from: batchProgress.from,
                        to: batchProgress.to
                      })
                    : t('toolkit.aramTools.pluginStatus.purchasing')
              }}
            </div>
          </div>
          <div class="flex flex-col gap-1.5">
            <div class="text-xs text-black/70 dark:text-white/80">
              {{ t('toolkit.aramTools.progress.label', { n: purchasePercent }) }}
            </div>
            <NProgress
              type="line"
              :height="8"
              :show-indicator="false"
              :percentage="purchasePercent"
            />
          </div>
        </div>

        <!-- 右：购买进度文字日志（固定高度、内部滚动，新日志自动滚到底部） -->
        <div
          class="flex min-h-0 flex-[5] flex-col overflow-hidden rounded-lg border border-black/10 bg-black/5 px-3 py-3 dark:border-white/10 dark:bg-white/5"
        >
          <div class="flex shrink-0 items-center justify-between gap-2">
            <div class="text-xs font-bold text-black/80 dark:text-white/90">
              {{ t('toolkit.aramTools.purchaseLog.title') }}
            </div>
            <NButton
              v-if="failedTargets.length"
              size="tiny"
              type="warning"
              secondary
              :disabled="isPurchasing || !lcs.isConnected"
              @click="retryFailed"
            >
              {{ t('toolkit.aramTools.purchaseLog.retry', { n: failedTargets.length }) }}
            </NButton>
          </div>
          <NScrollbar ref="logScrollbarRef" class="aram-log-scroll mt-1.5 min-h-0 flex-1">
            <div
              v-if="!purchaseLogs.length"
              class="flex h-full items-center justify-center text-xs text-black/50 dark:text-white/50"
            >
              {{ t('toolkit.aramTools.purchaseLog.empty') }}
            </div>
            <div v-else class="flex flex-col">
              <div
                v-for="(log, index) in purchaseLogs"
                :key="`${log.kind}-${log.id}-${index}`"
                class="flex items-center gap-2.5 border-b border-black/5 py-1.5 last:border-b-0 dark:border-white/10"
              >
                <span v-if="log.kind === 'info'" class="text-xs text-black/50 dark:text-white/50">
                  {{ t(log.key, log.params) }}
                </span>
                <template v-else>
                  <ChampionIcon class="cart-item__icon" :champion-id="log.id" />
                  <div class="min-w-0 flex-1 truncate text-sm text-black/80 dark:text-white/90">
                    {{ log.name }}
                  </div>
                  <span class="shrink-0 text-xs text-orange-500">
                    {{
                      log.price != null
                        ? `${log.price} ${t('toolkit.aramTools.panel.essenceUnit')}`
                        : t('toolkit.aramTools.panel.priceUnknown')
                    }}
                  </span>
                  <span
                    class="flex shrink-0 items-center gap-1 text-xs"
                    :class="log.ok ? 'text-black/70 dark:text-white/80' : 'text-red-500'"
                  >
                    <span class="max-w-[260px] truncate" :title="log.ok ? undefined : log.detail">
                      {{
                        log.ok
                          ? t('toolkit.aramTools.purchaseLog.success')
                          : t('toolkit.aramTools.purchaseLog.failure', {
                              reason: t(`toolkit.aramTools.purchaseLog.reason.${log.reason}`)
                            })
                      }}{{ !log.ok && log.detail ? `（${log.detail}）` : '' }}
                    </span>
                    <span class="shrink-0">
                      {{ t('toolkit.aramTools.purchaseLog.remaining', { n: log.remaining }) }}
                    </span>
                  </span>
                </template>
              </div>
            </div>
          </NScrollbar>
        </div>
      </div>

      <!-- 右侧边栏：购物车（第一行） -->
      <aside class="col-start-3 row-start-1 flex min-h-0 w-72 flex-col overflow-hidden">
        <div class="flex min-h-0 flex-1 flex-col">
          <!-- 固定 28px 行高与中间标题行共用中心线，mb-2 与主栏 gap-2 一致，购物车列表顶边仍对齐英雄网格顶边 -->
          <div
            class="relative mb-2 flex h-7 shrink-0 items-center justify-center px-3 text-center text-sm font-bold text-black/80 dark:text-white/90"
          >
            {{ t('toolkit.aramTools.cart.title') }}
            <NButton
              v-if="cartItems.length"
              size="tiny"
              quaternary
              class="absolute top-1/2 right-0 -translate-y-1/2"
              :disabled="isPurchasing || !lcs.isConnected"
              @click="clearSelection"
            >
              {{ t('toolkit.aramTools.cart.clear') }}
            </NButton>
          </div>
          <div
            class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-black/5 dark:bg-white/5"
          >
            <NScrollbar class="min-h-0 flex-1">
              <div
                v-if="!cartItems.length"
                class="px-3 py-8 text-center text-xs text-black/50 dark:text-white/50"
              >
                {{ t('toolkit.aramTools.cart.empty') }}
              </div>
              <div
                v-for="item in cartItems"
                :key="item.id"
                class="flex items-center gap-2.5 border-b border-black/5 px-3 py-2.5 last:border-b-0 dark:border-white/10"
              >
                <ChampionIcon class="cart-item__icon cart-item__icon-lg" :champion-id="item.id" />
                <div class="min-w-0 flex-1 truncate text-base text-black/80 dark:text-white/90">
                  {{ item.name }}
                </div>
                <span class="shrink-0 text-sm text-orange-500">
                  {{
                    item.price != null
                      ? `${item.price} ${t('toolkit.aramTools.panel.essenceUnit')}`
                      : t('toolkit.aramTools.panel.priceUnknown')
                  }}
                </span>
                <NButton
                  size="tiny"
                  quaternary
                  circle
                  :title="t('toolkit.aramTools.cart.remove')"
                  :aria-label="t('toolkit.aramTools.cart.remove')"
                  @click="toggleChampion(item.id)"
                >
                  <template #icon>
                    <NIcon :size="16">
                      <Delete24Regular />
                    </NIcon>
                  </template>
                </NButton>
              </div>
            </NScrollbar>
          </div>
        </div>
      </aside>

      <!-- 右下：购物车结算卡片（与左下资产统计卡片同处网格第 2 行，顶边对齐，紧凑高度；文字在上、按钮在下） -->
      <div
        class="col-start-3 row-start-2 flex flex-col justify-between rounded-lg border border-black/10 bg-black/5 px-3 py-2.5 dark:border-white/10 dark:bg-white/5"
      >
        <div class="flex flex-col gap-1">
          <div class="text-xs text-black/70 dark:text-white/80">
            {{ t('toolkit.aramTools.cart.selectedCount', { n: selectedUnowned.length }) }}
          </div>
          <div class="text-xs" :class="isInsufficient ? 'text-red-500' : 'text-orange-500'">
            {{ t('toolkit.aramTools.cart.totalCost', { n: totalCost.toLocaleString() }) }}
          </div>
          <!-- 余额不足不再单独占行，避免把整条底栏撑高 -->
          <div
            class="text-xs"
            :class="isInsufficient ? 'text-red-500' : 'text-black/70 dark:text-white/80'"
          >
            {{ t('toolkit.aramTools.cart.balance', { n: remaining.toLocaleString() }) }}
            <span v-if="isInsufficient" class="ml-1 text-red-500">
              {{ t('toolkit.aramTools.cart.insufficient') }}
            </span>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <!-- 取消周免一分为二：左红取消峡谷周免、右蓝取消乱斗周免，各占一半宽度 -->
          <div class="flex gap-2">
            <NButton
              size="small"
              type="error"
              secondary
              class="min-w-0 flex-1 whitespace-nowrap"
              :disabled="!hasSelectedRiftFree"
              @click="deselectRiftFree"
            >
              {{ t('toolkit.aramTools.panel.deselectRiftFree') }}
            </NButton>
            <NButton
              size="small"
              type="info"
              secondary
              class="min-w-0 flex-1 whitespace-nowrap"
              :disabled="!hasSelectedAramFree"
              @click="deselectWeekFree"
            >
              {{ t('toolkit.aramTools.panel.deselectAramFree') }}
            </NButton>
          </div>
          <NButton
            type="primary"
            size="small"
            block
            :loading="isPurchasing"
            :disabled="!canPurchase"
            @click="purchaseAll"
          >
            {{ t('toolkit.aramTools.cart.purchase') }}
          </NButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import SettingsSection from '@renderer-shared/components/settings-navigation/SettingsSection.vue'
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { useActivated } from '@renderer-shared/composables/useActivated'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { profileIconUri } from '@renderer-shared/shards/league-client/game-data-assets'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { writeClipboardText } from '@renderer-shared/utils/clipboard'
import { BLUE_ESSENCE_CURRENCY } from '@shared/http-api-axios-helper/league-client/store'
import { Copy24Regular, Delete24Regular } from '@vicons/fluent'
import { DoneSharp } from '@vicons/material'
import { useTimeoutFn } from '@vueuse/core'
import { useTranslation } from 'i18next-vue'
import {
  NAlert,
  NButton,
  NCheckbox,
  NIcon,
  NInput,
  NProgress,
  NScrollbar,
  NSelect,
  useDialog,
  useMessage
} from 'naive-ui'
import type { ScrollbarInst } from 'naive-ui'
import { computed, nextTick, ref, watch } from 'vue'

import AramHeroGrid from './AramHeroGrid.vue'
import { useAramAssets } from './use-aram-assets'
import { useAramPresets } from './use-aram-presets'
import { useAramWeekFree } from './use-aram-week-free'
import { useRiftWeekFree } from './use-rift-week-free'

const { t } = useTranslation()

const lc = useInstance(LeagueClientRenderer)
const lcs = useLeagueClientStore()
const message = useMessage()
const dialog = useDialog()
const isActivated = useActivated()

const {
  champions,
  ownedIds,
  freeIds,
  blueEssence,
  priceMap,
  isRefreshing,
  refresh,
  refreshWallet,
  resetAssets,
  ensurePrices,
  checkOwned,
  getPrice
} = useAramAssets()

const {
  state,
  activePreset,
  setActivePreset,
  createPreset,
  renamePreset,
  removePreset,
  setPresetChampions
} = useAramPresets()

const { buildIds: buildWeekFreeIds, ensureLoaded: ensureWeekFreeLoaded } = useAramWeekFree()
const { buildIds: buildRiftFreeIds, ensureLoaded: ensureRiftFreeLoaded } = useRiftWeekFree()

const selectedIds = ref<Set<number>>(new Set())
const roleFilter = ref<string[]>([])
const priceFilter = ref<number[]>([])
// 默认不勾选「显示峡谷周免」「显示乱斗周免」与「显示已拥有」，仅展示可购买的英雄
const showRiftFree = ref(false)
const showAramFree = ref(false)
const showOwned = ref(false)
const sortMode = ref<'default' | 'priceAsc' | 'priceDesc' | null>(null)

interface PurchaseTarget {
  id: number
  name: string
}

const isPurchasing = ref(false)
/** 购买日志：单个英雄的结果，或批量 / 停止提示 */
type PurchaseLog =
  | {
      kind: 'champion'
      id: number
      name: string
      price: number | null
      ok: boolean
      /** 失败原因对应的 i18n 键名后缀，成功时为空串 */
      reason: string
      /** 原始错误信息，仅用于悬浮提示排查 */
      detail: string
      remaining: number
    }
  | {
      kind: 'info'
      id: number
      /** i18n 键名，渲染时翻译 */
      key: string
      params: Record<string, number>
    }

const purchaseLogs = ref<PurchaseLog[]>([])
const purchaseTotal = ref(0)
const purchaseProcessed = ref(0)
/** 批量提交阶段的当前批次信息，用于展示「第几批、等待第几个英雄」 */
const batchProgress = ref<{ index: number; total: number; from: number; to: number } | null>(null)
/** 本轮购买失败的英雄，供「重试失败项」使用（跨轮次累积，成功后自动移除） */
const failedTargets = ref<PurchaseTarget[]>([])
/** 用户请求中止批量购买：立即中断进行中的请求并跳出循环 */
const purchaseCancelled = ref(false)
/** 进行中购买请求的取消句柄 */
const purchaseAbortController = ref<AbortController | null>(null)
const logScrollbarRef = ref<ScrollbarInst | null>(null)

const ROLES = ['FIGHTER', 'TANK', 'MAGE', 'ASSASSIN', 'MARKSMAN', 'SUPPORT']

/** 常规英雄的蓝色精粹价格档位（用作价格未加载时的兜底） */
const FALLBACK_PRICE_TIERS = [450, 1350, 3150, 4800, 6300]

const roleOptions = computed(() =>
  ROLES.map((role) => ({ label: t(`toolkit.aramTools.roles.${role}`), value: role }))
)

const sortOptions = computed(() => [
  { label: t('toolkit.aramTools.panel.sortByName'), value: 'default' },
  { label: t('toolkit.aramTools.panel.sortPriceAsc'), value: 'priceAsc' },
  { label: t('toolkit.aramTools.panel.sortPriceDesc'), value: 'priceDesc' }
])

/**
 * 价格档位直接从已加载的英雄价格中归纳，保证列表中的每个价格都能被筛选到；
 * 价格尚未加载时退回到常规档位。
 */
const priceTiers = computed(() => {
  const set = new Set<number>()
  for (const price of priceMap.value.values()) {
    if (typeof price === 'number' && price > 0) {
      set.add(price)
    }
  }

  const list = [...set].sort((a, b) => a - b)
  return list.length ? list : FALLBACK_PRICE_TIERS
})

const priceTierOptions = computed(() =>
  priceTiers.value.map((tier) => ({
    label: `${tier} ${t('toolkit.aramTools.panel.essenceUnit')}`,
    value: tier
  }))
)

/** 英雄池中真正已拥有的数量（与卡片状态、总池数量保持一致） */
const ownedCount = computed(() =>
  champions.value.reduce((count, champion) => count + (ownedIds.value.has(champion.id) ? 1 : 0), 0)
)

const unownedCount = computed(() => Math.max(0, champions.value.length - ownedCount.value))

/**
 * 最终生效的大乱斗周免集合：只由官方大乱斗免费英雄名单（或本地缓存 / LCU freeToPlay 兜底）决定，
 * 与手动勾选状态完全无关。
 */
const aramWeekFreeIds = computed(() => buildWeekFreeIds(champions.value, freeIds.value))

/** 最终生效的峡谷周免集合：由官方「每周免费英雄」名单（或本地缓存）决定，与手动勾选状态完全无关 */
const riftFreeIds = computed(() => buildRiftFreeIds(champions.value))

/** 当前勾选中是否包含峡谷周免英雄 */
const hasSelectedRiftFree = computed(() => {
  for (const id of selectedIds.value) {
    if (riftFreeIds.value.has(id)) {
      return true
    }
  }
  return false
})

/** 当前勾选中是否包含大乱斗周免英雄 */
const hasSelectedAramFree = computed(() => {
  for (const id of selectedIds.value) {
    if (aramWeekFreeIds.value.has(id)) {
      return true
    }
  }
  return false
})

/** 按筛选条件（定位 / 价格 / 显示开关）过滤后的英雄 */
const filteredChampions = computed(() => {
  const roles = roleFilter.value
  const tiers = priceFilter.value

  return champions.value.filter((champion) => {
    const owned = ownedIds.value.has(champion.id)
    const aramFree = aramWeekFreeIds.value.has(champion.id)
    const riftFree = riftFreeIds.value.has(champion.id)

    if (owned && !showOwned.value) {
      return false
    }

    // 未拥有的英雄只有在其所属周免池被勾选展示时才可见；两个池同时勾选时取并集
    if (!owned && (aramFree || riftFree)) {
      const inCheckedPool =
        (aramFree && showAramFree.value) || (riftFree && showRiftFree.value)
      if (!inCheckedPool) {
        return false
      }
    }

    if (roles.length && !champion.roles.some((role) => roles.includes(role.toUpperCase()))) {
      return false
    }

    if (tiers.length) {
      const price = getPrice(champion.id)
      if (typeof price !== 'number' || !tiers.includes(price)) {
        return false
      }
    }

    return true
  })
})

/** 在筛选结果上排序（名称排序为默认，价格未知的始终排在末尾） */
const sortedChampions = computed(() => {
  const mode = sortMode.value ?? 'default'

  if (mode === 'default') {
    // 默认按英雄名称排序
    return [...filteredChampions.value].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'))
  }

  const fallback = mode === 'priceAsc' ? Number.MAX_SAFE_INTEGER : -1
  const priceValue = (id: number) => {
    const price = getPrice(id)
    return typeof price === 'number' ? price : fallback
  }

  const list = [...filteredChampions.value]
  list.sort((a, b) =>
    mode === 'priceAsc' ? priceValue(a.id) - priceValue(b.id) : priceValue(b.id) - priceValue(a.id)
  )
  return list
})

const selectedUnowned = computed(() =>
  champions.value.filter(
    (champion) => selectedIds.value.has(champion.id) && !ownedIds.value.has(champion.id)
  )
)

const purchasable = computed(() =>
  selectedUnowned.value.filter((champion) => typeof getPrice(champion.id) === 'number')
)

const totalCost = computed(() =>
  purchasable.value.reduce((sum, champion) => sum + (getPrice(champion.id) ?? 0), 0)
)

const remaining = computed(() => blueEssence.value - totalCost.value)

/** 预计消耗超出当前余额时为真，用于标红提示并禁用购买 */
const isInsufficient = computed(() => remaining.value < 0)

const canPurchase = computed(
  () =>
    lcs.isConnected && !isPurchasing.value && purchasable.value.length > 0 && !isInsufficient.value
)

const cartItems = computed(() =>
  selectedUnowned.value.map((champion) => ({
    id: champion.id,
    name: champion.name,
    price: getPrice(champion.id) ?? null
  }))
)

/** 本次批量购买的总数 / 已完成数 / 百分比，用于插件状态卡片的进度条展示 */
const purchasePercent = computed(() =>
  purchaseTotal.value > 0 ? Math.round((purchaseProcessed.value / purchaseTotal.value) * 100) : 0
)

// 新日志追加后自动滚动到底部（超出范围的 scrollTop 会被浏览器自动钳制）
watch(
  () => purchaseLogs.value.length,
  async () => {
    await nextTick()
    logScrollbarRef.value?.scrollTo({ top: 999999 })
  }
)

const summonerCopied = ref(false)
const { start: startSummonerCopiedTimer } = useTimeoutFn(() => {
  summonerCopied.value = false
}, 2000)

const copySummonerName = async () => {
  const me = lcs.summoner.me
  if (!me) {
    return
  }

  try {
    await writeClipboardText(`${me.gameName}#${me.tagLine}`)
    summonerCopied.value = true
    startSummonerCopiedTimer()
    message.success(() => t('toolkit.aramTools.summoner.copied'))
  } catch {
    message.error(() => t('toolkit.aramTools.summoner.copyFailed'))
  }
}

const toggleChampion = (championId: number) => {
  // 勾选同时服务于预设编辑与购物车：已拥有英雄也可勾选，
  // 购物车与结算仍只统计未拥有的英雄（见 selectedUnowned / purchasable）
  const next = new Set(selectedIds.value)
  if (next.has(championId)) {
    next.delete(championId)
  } else {
    next.add(championId)
  }
  selectedIds.value = next
}

const clearSelection = () => {
  selectedIds.value = new Set()
}

/** 全选当前列表 / 筛选结果中的英雄（含已拥有，便于全英雄账号构建预设） */
const selectAllVisible = () => {
  selectedIds.value = new Set(sortedChampions.value.map((champion) => champion.id))
}

/** 取消勾选中所有大乱斗周免英雄，保留其他已勾选英雄 */
const deselectWeekFree = () => {
  const freeIds = aramWeekFreeIds.value
  if (!freeIds.size || !selectedIds.value.size) {
    return
  }

  const next = new Set(selectedIds.value)
  for (const id of freeIds) {
    next.delete(id)
  }
  selectedIds.value = next
}

/** 取消勾选中所有峡谷周免英雄，保留其他已勾选英雄 */
const deselectRiftFree = () => {
  const freeIds = riftFreeIds.value
  if (!freeIds.size || !selectedIds.value.size) {
    return
  }

  const next = new Set(selectedIds.value)
  for (const id of freeIds) {
    next.delete(id)
  }
  selectedIds.value = next
}

const onLoadPresetSelection = () => {
  const preset = activePreset.value
  if (!preset) {
    return
  }
  // 预设中可能包含已拥有英雄，载入后需可见才能继续调整
  showOwned.value = true
  selectedIds.value = new Set(preset.championIds)
}

const onSaveSelectionToPreset = () => {
  const preset = activePreset.value
  if (!preset) {
    return
  }
  setPresetChampions(preset.id, [...selectedIds.value])
  message.success(() => t('toolkit.aramTools.presets.saveSuccess', { n: selectedIds.value.size }))
}

const onRenamePreset = (value: string) => {
  const preset = activePreset.value
  if (!preset) {
    return
  }
  renamePreset(preset.id, value)
}

const onCreatePreset = () => {
  createPreset()
  // 全英雄账号下若不显示已拥有英雄，新建预设后将无英雄可勾选
  showOwned.value = true
}

const confirmRemovePreset = (id: string, name: string) => {
  dialog.warning({
    title: t('toolkit.aramTools.presets.removeConfirmTitle'),
    content: t('toolkit.aramTools.presets.removeConfirm', { name }),
    positiveText: t('toolkit.aramTools.presets.remove'),
    negativeText: t('common:cancel'),
    onPositiveClick: () => {
      removePreset(id)
    }
  })
}

const presetOptions = computed(() =>
  state.presets.map((preset) => ({ label: preset.name, value: preset.id }))
)

const onRemovePreset = () => {
  const preset = activePreset.value
  if (!preset) {
    return
  }
  confirmRemovePreset(preset.id, preset.name)
}

const onRefresh = async () => {
  try {
    await refresh()
    message.success(() => t('toolkit.aramTools.assets.refreshSuccess'))
  } catch (error: any) {
    message.warning(() => t('toolkit.aramTools.assets.refreshFailed', { reason: error.message }))
  }
}

/** 把 LCU 返回的英文错误归一到可翻译的原因键名 */
const purchaseReasonOf = (error: any): string => {
  const status = error?.response?.status
  const raw = String(
    error?.response?.data?.message ??
      error?.response?.data?.errorCode ??
      error?.message ??
      error ??
      ''
  ).toLowerCase()

  if (status === 402 || /not.?enough|insufficient|currency|balance/.test(raw)) {
    return 'insufficient'
  }
  if (/already|owned/.test(raw)) {
    return 'owned'
  }
  if (status === 404 || /not.?found|no such/.test(raw)) {
    return 'notFound'
  }
  if (status === 401 || status === 403 || /unauthorized|forbidden/.test(raw)) {
    return 'unauthorized'
  }
  if (status === 429 || /rate.?limit|too many requests/.test(raw)) {
    return 'rateLimited'
  }
  if (status === 400 || /bad request/.test(raw)) {
    return 'badRequest'
  }
  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /internal.?error|server.?error|service.?unavailable|bad.?gateway/.test(raw)
  ) {
    return 'serverError'
  }
  if (/timeout|timed out/.test(raw)) {
    return 'timeout'
  }
  if (/network|econn|socket|connect|offline/.test(raw)) {
    return 'network'
  }
  return 'unknown'
}

/**
 * 限流与服务端 5xx 响应很快，值得在这里重试。
 *
 * 超时和网络错误不在此重试：LCU 的请求超时为 17.5 秒，且主进程的 axios-retry 不会重试
 * 超时（`ECONNABORTED` 被排除）与非幂等的 POST，叠加重试会让单个英雄卡住近一分钟。
 * 这类失败直接留给用户手动「重试失败项」。
 */
const isTransientPurchaseReason = (reason: string): boolean =>
  reason === 'rateLimited' || reason === 'serverError'

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** 购买之间留一点间隔，避免连续请求触发商城限流 */
const PURCHASE_INTERVAL_MS = 600
/** 单次批量提交的最大件数：实测 5 件一批最优（慢响应是服务端随机的，3 件批次更多总耗时反而长） */
const PURCHASE_BATCH_SIZE = 5
/** 临时错误重试次数与退避间隔 */
const PURCHASE_RETRY_DELAYS_MS = [1000, 2000]

/** 原始错误信息只保留给悬浮提示，界面统一展示翻译后的原因 */
const purchaseErrorDetail = (error: any): string =>
  String(
    error?.response?.data?.message ??
      error?.response?.data?.errorCode ??
      error?.message ??
      error ??
      ''
  )

/** 失败英雄去重记录，跨轮次累积 */
const addFailedTarget = (target: PurchaseTarget) => {
  if (!failedTargets.value.some((item) => item.id === target.id)) {
    failedTargets.value.push(target)
  }
}

interface PurchaseEntry {
  target: PurchaseTarget
  price: number
}

/** 单个英雄的购买结果 */
interface PurchaseOutcome {
  ok: boolean
  reason: string
  detail: string
  /** 请求被「停止」中断，调用方不应记录为失败 */
  cancelled?: boolean
}

/** 请求被「停止」取消时的错误，与真实失败区分开 */
const isAbortError = (error: any): boolean =>
  error?.code === 'ERR_CANCELED' ||
  error?.name === 'CanceledError' ||
  error?.name === 'AbortError' ||
  /canceled|cancelled|aborted/i.test(String(error?.message ?? ''))

/** 结果不确定的失败：LCU 可能已经完成扣款与发放，需要以库存为准 */
const isAmbiguousPurchaseReason = (reason: string): boolean =>
  reason === 'serverError' || reason === 'timeout' || reason === 'network'

/** 单品核对的并发上限：并行查询但不要一次打太多，避免拖垮客户端 */
const RECONCILE_CONCURRENCY = 5
/** 停止核对后延迟复查的间隔：等在途批次在服务端落地 */
const LATE_ARRIVAL_RECHECK_MS = 5000

/**
 * 用单品实时接口核对目标：确认到账的记为成功。
 *
 * 各英雄的查询相互独立，按并发上限 5 并行发出，避免客户端繁忙时逐个串行等 20 秒。
 * 批量提交超时或被停止后都走这里，不再依赖 owned-champions-minimal（客户端繁忙时会连续超时）。
 * 停止后的强制核对不传 signal，避免被已中止的控制器直接跳过。
 */
const reconcileOwned = async (
  targets: PurchaseTarget[],
  outcomes: Map<number, PurchaseOutcome>,
  signal?: AbortSignal
) => {
  const pending = targets.filter((target) => !outcomes.get(target.id)?.ok)

  // 简单工作池：并发上限 5，游标在同步代码里递增，不会出现重复取任务
  let cursor = 0
  const workers = Array.from(
    { length: Math.min(RECONCILE_CONCURRENCY, pending.length) },
    async () => {
      while (cursor < pending.length) {
        const target = pending[cursor++]

        if (await checkOwned(target.id, signal)) {
          outcomes.set(target.id, { ok: true, reason: '', detail: '' })
        }
      }
    }
  )

  await Promise.all(workers)
}

/** 一次性批量提交一批目标；失败时由调用方按库存决定是否退回逐个购买 */
const purchaseBatch = async (entries: PurchaseEntry[], signal?: AbortSignal) => {
  try {
    await lc.api.store.purchaseItems(
      {
        items: entries.map(({ target, price }) => ({
          itemKey: { inventoryType: 'CHAMPION', itemId: target.id },
          purchaseCurrencyInfo: { currencyType: BLUE_ESSENCE_CURRENCY, price },
          quantity: 1
        }))
      },
      { signal }
    )
  } catch {
    // 忽略：批量失败或被停止都不影响后续按库存核对
  }
}

/**
 * 单个英雄的购买。
 *
 * 失败后先确认是否已经到账：超时与 5xx 下 LCU 可能已经完成购买，
 * 此时直接记为成功，既不重试也不进入失败列表。
 *
 * `balance` 为本次请求前可用的蓝色精粹，用于把「余额不足导致的 500」还原成正确原因。
 */
const purchaseOne = async (
  target: PurchaseTarget,
  price: number,
  balance: number,
  signal?: AbortSignal
): Promise<PurchaseOutcome> => {
  let lastReason = ''
  let lastDetail = ''

  for (let attempt = 0; attempt <= PURCHASE_RETRY_DELAYS_MS.length; attempt++) {
    try {
      await lc.api.store.purchaseChampion(target.id, price, BLUE_ESSENCE_CURRENCY, { signal })
      return { ok: true, reason: '', detail: '' }
    } catch (error: any) {
      if (isAbortError(error)) {
        return { ok: false, reason: '', detail: '', cancelled: true }
      }

      lastReason = purchaseReasonOf(error)
      lastDetail = purchaseErrorDetail(error)

      // LCU 余额不足时返回 500 而非 402，需结合余额判定，避免误报为商城服务异常
      if (
        lastReason === 'serverError' &&
        error?.response?.status === 500 &&
        price > balance
      ) {
        lastReason = 'insufficient'
      }

      if (isAmbiguousPurchaseReason(lastReason) && (await checkOwned(target.id, signal))) {
        return { ok: true, reason: '', detail: '' }
      }

      if (
        !isTransientPurchaseReason(lastReason) ||
        attempt === PURCHASE_RETRY_DELAYS_MS.length ||
        purchaseCancelled.value
      ) {
        break
      }

      await sleep(PURCHASE_RETRY_DELAYS_MS[attempt])
    }
  }

  return { ok: false, reason: lastReason || 'unknown', detail: lastDetail }
}

/**
 * 批量购买给定英雄。
 *
 * 先一次性拉齐全部目标价格并整体提交；批量失败或未全部到账时退回逐个购买，
 * 最后用已拥有列表统一核对每个英雄的真实结果。
 *
 * `reset` 为 true 表示新一轮购买（清空日志）；为 false 用于重试，保留已有日志并追加本轮结果。
 */
/** 提示类日志的递减 id，用于列表 key 与英雄日志区分 */
let infoLogSeq = 0

const runPurchase = async (targets: PurchaseTarget[], reset: boolean) => {
  if (!targets.length) {
    return
  }

  isPurchasing.value = true
  purchaseCancelled.value = false
  const controller = new AbortController()
  purchaseAbortController.value = controller
  const { signal } = controller

  if (reset) {
    purchaseLogs.value = []
  }
  purchaseProcessed.value = 0
  purchaseTotal.value = targets.length
  batchProgress.value = null

  const pushInfo = (key: string, params: Record<string, number> = {}) => {
    purchaseLogs.value.push({ kind: 'info', id: --infoLogSeq, key, params })
  }

  const outcomes = new Map<number, PurchaseOutcome>()
  const prices = new Map<number, number>()
  let success = 0
  let failed = 0
  let cancelled = false

  try {

    // 一次性拉齐全部目标价格，避免逐个请求商城接口
    await ensurePrices(targets.map((target) => target.id))

    const entries: PurchaseEntry[] = []
    for (const target of targets) {
      const price = getPrice(target.id)
      if (typeof price === 'number' && price > 0) {
        prices.set(target.id, price)
        entries.push({ target, price })
      } else {
        purchaseProcessed.value += 1
        outcomes.set(target.id, { ok: false, reason: 'priceUnavailable', detail: '' })
      }
    }

    // 按批切分后依次提交；单次提交过多会让国服客户端长时间无响应
    if (entries.length && !purchaseCancelled.value) {
      const batchTotal = Math.ceil(entries.length / PURCHASE_BATCH_SIZE)

      for (let start = 0; start < entries.length; start += PURCHASE_BATCH_SIZE) {
        if (purchaseCancelled.value) {
          break
        }

        const chunk = entries.slice(start, start + PURCHASE_BATCH_SIZE)
        const index = start / PURCHASE_BATCH_SIZE + 1
        batchProgress.value = {
          index,
          total: batchTotal,
          from: start + 1,
          to: start + chunk.length
        }

        await purchaseBatch(chunk, signal)

        if (purchaseCancelled.value) {
          break
        }

        purchaseProcessed.value += chunk.length
        pushInfo('toolkit.aramTools.purchaseLog.batchSubmitted', { n: index, count: chunk.length })
      }

      batchProgress.value = null
      // 批量提交后逐个用单品实时接口核对：确认到账的记成功，未到账的交给下面的补买循环
      if (!purchaseCancelled.value) {
        await reconcileOwned(
          entries.map((entry) => entry.target),
          outcomes,
          signal
        )
      }
    }

    // 批量未到账的，退回逐个购买
    // 逐个购买期间不复用 blueEssence 快照，改用本地累计余额，保证 500 的原因判定准确；
    // 累计需包含批量阶段已成功花掉的 BE，否则余额判定会按旧余额算
    let spent = entries
      .filter((entry) => outcomes.get(entry.target.id)?.ok)
      .reduce((sum, entry) => sum + entry.price, 0)
    for (const entry of entries) {
      if (purchaseCancelled.value) {
        break
      }

      if (!outcomes.has(entry.target.id)) {
        const outcome = await purchaseOne(
          entry.target,
          entry.price,
          blueEssence.value - spent,
          signal
        )
        outcomes.set(entry.target.id, outcome)

        if (outcome.cancelled) {
          break
        }

        if (outcome.ok) {
          spent += entry.price
        }

        await sleep(PURCHASE_INTERVAL_MS)
      }
    }

    // 停止后强制核对：已发出的批次可能仍在服务端到账，用单品实时接口确认并补进日志
    cancelled = purchaseCancelled.value
    if (cancelled) {
      await reconcileOwned(targets, outcomes)

      // 停止核对完成时仍未到账的，等 5 秒再复查一轮：在途批次可能在服务端迟到落地，查到的补记进日志
      const unresolved = targets.filter((target) => !outcomes.get(target.id)?.ok)
      if (unresolved.length) {
        await sleep(LATE_ARRIVAL_RECHECK_MS)
        await reconcileOwned(unresolved, outcomes)
      }
    }

    targets.forEach((target, index) => {
      const outcome = outcomes.get(target.id)
      if (!outcome || outcome.cancelled) {
        return
      }

      if (outcome.ok) {
        if (!ownedIds.value.has(target.id)) {
          ownedIds.value = new Set([...ownedIds.value, target.id])
        }
        success += 1
        failedTargets.value = failedTargets.value.filter((item) => item.id !== target.id)
      } else {
        failed += 1
        addFailedTarget(target)
      }

      purchaseLogs.value.push({
        kind: 'champion',
        id: target.id,
        name: target.name,
        price: prices.get(target.id) ?? null,
        ok: outcome.ok,
        reason: outcome.reason,
        detail: outcome.detail,
        remaining: targets.length - index - 1
      })
    })

    if (cancelled) {
      pushInfo('toolkit.aramTools.purchaseLog.stopped')
    }

    // 购买结束后刷新钱包余额，并把已购英雄移出勾选，避免购物车残留已购项
    const purchasedIds = targets
      .filter((target) => outcomes.get(target.id)?.ok)
      .map((target) => target.id)
    if (purchasedIds.length) {
      const next = new Set(selectedIds.value)
      for (const id of purchasedIds) {
        next.delete(id)
      }
      selectedIds.value = next
    }
    await refreshWallet().catch(() => {})
  } finally {
    // 无论成功、失败还是抛异常，都复位购买状态，避免按钮永久卡在 loading
    purchaseAbortController.value = null
    batchProgress.value = null
    isPurchasing.value = false
    purchaseCancelled.value = false
  }

  if (cancelled) {
    // 批次中止时无法确认在途请求的结果，成功数未知，不展示可能误导的「成功 0 个」
    message.warning(() =>
      success > 0
        ? t('toolkit.aramTools.cart.cancelled', { success })
        : t('toolkit.aramTools.purchaseLog.stopped')
    )
  } else if (failed > 0) {
    message.warning(() => t('toolkit.aramTools.cart.finishedWithFailures', { success, failed }))
  } else {
    message.success(() => t('toolkit.aramTools.cart.finished', { success, failed }))
  }
}

const purchaseAll = () => {
  if (!selectedUnowned.value.length) {
    message.warning(() => t('toolkit.aramTools.cart.needSelect'))
    return
  }

  const targets = selectedUnowned.value.map((champion) => ({
    id: champion.id,
    name: champion.name
  }))

  // 批量购买会真实消耗蓝色精粹，执行前二次确认数量与总消耗，防止误触
  dialog.warning({
    title: t('toolkit.aramTools.cart.confirmTitle'),
    content: t('toolkit.aramTools.cart.confirmContent', {
      n: targets.length,
      cost: totalCost.value.toLocaleString()
    }),
    positiveText: t('toolkit.aramTools.cart.purchase'),
    negativeText: t('common:cancel'),
    onPositiveClick: () => runPurchase(targets, true)
  })
}

/** 只重试上一轮购买失败的英雄 */
const retryFailed = async () => {
  const targets = [...failedTargets.value]
  if (!targets.length) {
    return
  }

  await runPurchase(targets, false)
}

/** 请求中止批量购买，当前英雄处理完后停止 */
const cancelPurchase = () => {
  if (!isPurchasing.value) {
    return
  }

  purchaseCancelled.value = true
  purchaseAbortController.value?.abort()
}

const shouldReload = computed(() => isActivated.value && lcs.isConnected)

// 英雄总表就绪后自动同步官方周免名单（大乱斗 + 召唤师峡谷，主进程发起以规避跨域限制）；
// 大乱斗请求失败时回退本地缓存 / LCU freeToPlay 名单，整个过程不涉及任何手动勾选状态。
watch(
  () => champions.value.length,
  () => {
    if (champions.value.length) {
      void ensureWeekFreeLoaded(champions.value)
      void ensureRiftFreeLoaded(champions.value)
    }
  },
  { immediate: true }
)

// 连接且英雄列表就绪后，按需一次性拉取全部英雄的蓝色精粹价格
watch(
  () => [shouldReload.value, champions.value.length] as const,
  () => {
    if (shouldReload.value && champions.value.length) {
      ensurePrices(champions.value.map((champion) => champion.id))
    }
  },
  { immediate: true }
)

watch(
  shouldReload,
  async (value) => {
    if (value) {
      await refresh()
    }
  },
  { immediate: true }
)

// 客户端断开时清空资产状态，避免切号/换区后残留上一个账号的价格缓存与状态；
// 重连后由上面的 shouldReload 监听重新拉取
watch(
  () => lcs.isConnected,
  (connected) => {
    if (!connected) {
      // 断连时同步中止进行中的购买，避免后台循环继续跑
      cancelPurchase()
      resetAssets()
    }
  }
)
</script>

<style scoped>
@reference '@renderer-shared/assets/css/tailwind.css';

.aram-left-scroll :deep(.n-scrollbar-content) {
  height: 100%;
}

/* 日志区空态需要在可视区内垂直居中 */
.aram-log-scroll :deep(.n-scrollbar-content) {
  height: 100%;
}

/* 左侧分组标题与控件文字水平居中 */
.aram-left-scroll :deep(.settings-section-header) {
  text-align: center;
}

.aram-left-scroll :deep(.n-base-selection-placeholder),
.aram-left-scroll :deep(.n-base-selection-placeholder__inner),
.aram-left-scroll :deep(.n-base-selection-input__content) {
  text-align: center;
}

.aram-left-scroll :deep(.n-base-selection-placeholder__inner),
.aram-left-scroll :deep(.n-base-selection-input__content) {
  width: 100%;
}

.aram-left-scroll :deep(.n-input__input-el),
.aram-left-scroll :deep(.n-input__placeholder) {
  text-align: center;
}

.cart-item__icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  flex-shrink: 0;
}

/* 购物车列表使用更大的头像，与加大的名称文字匹配 */
.cart-item__icon-lg {
  width: 40px;
  height: 40px;
  border-radius: 8px;
}
</style>
