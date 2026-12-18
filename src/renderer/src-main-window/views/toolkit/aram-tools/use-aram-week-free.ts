import { useInstance } from '@renderer-shared/shards'
import { ExtraAssetsRenderer } from '@renderer-shared/shards/extra-assets'
import { SettingUtilsRenderer } from '@renderer-shared/shards/setting-utils'
import { ChampionSimple } from '@shared/types/league-client/game-data'
import { computed, reactive, ref } from 'vue'

const NAMESPACE = 'aram-tools-week-free'

/** 官方名单至少应有这么多条时才视为有效，避免旧版本/异常数据造成的失真 */
const MIN_PLAUSIBLE_COUNT = 20

interface AramWeekFreeState {
  /** 最近一次从官方数据源解析出的名单，同时充当离线缓存 */
  remoteIds: number[]
  lastSyncedAt: number | null
}

const state = reactive<AramWeekFreeState>({
  remoteIds: [],
  lastSyncedAt: null
})

const isFromRemote = ref(false)
const isSyncing = ref(false)
const lastError = ref<string | null>(null)

let initPromise: Promise<void> | null = null
let autoSyncStarted = false

function isPlausible(ids: number[]): boolean {
  return ids.length >= MIN_PLAUSIBLE_COUNT
}

/**
 * 大乱斗免费英雄名单管理。
 *
 * 页面加载时自动请求官方数据源；成功后持久化到本地并用于打标，
 * 失败时回退到上一次成功缓存，再退回到 LCU 自身的 freeToPlay 名单
 * （国服数据源不覆盖外服，外服以客户端名单为准）。
 * 该名单与购物车的「手动勾选」完全独立，勾选英雄不会影响周免标签。
 */
export function useAramWeekFree() {
  const settingUtils = useInstance(SettingUtilsRenderer)
  const extraAssets = useInstance(ExtraAssetsRenderer)

  if (!initPromise) {
    initPromise = (async () => {
      await settingUtils.savedPropVue(NAMESPACE, state, 'remoteIds', {
        watchOptions: { deep: true }
      })
      await settingUtils.savedPropVue(NAMESPACE, state, 'lastSyncedAt')

      // 旧版本可能写入过不完整的数据（例如仅 1 条），这里直接丢弃
      if (!isPlausible(state.remoteIds)) {
        state.remoteIds = []
      }

      isFromRemote.value = state.remoteIds.length > 0
    })()
  }

  const hasRemote = computed(() => state.remoteIds.length > 0)
  const lastSyncedAt = computed(() => state.lastSyncedAt)

  /**
   * 计算最终生效的周免 id 集合：
   * 官方名单 / 本地缓存优先，缺失时使用 LCU freeToPlay 名单兜底。
   */
  const buildIds = (_champions: ChampionSimple[], clientFreeIds?: Set<number>): Set<number> => {
    return state.remoteIds.length ? new Set(state.remoteIds) : new Set(clientFreeIds ?? [])
  }

  const applyResult = (ids: number[], champions: ChampionSimple[]): boolean => {
    const available = new Set(champions.map((champion) => champion.id))
    const valid = [...new Set(ids)].filter((id) => available.has(id))

    if (!isPlausible(valid)) {
      return false
    }

    state.remoteIds = valid
    state.lastSyncedAt = Date.now()
    isFromRemote.value = true
    return true
  }

  /** 请求主进程拉取官方大乱斗免费英雄名单 */
  const sync = async (champions: ChampionSimple[]): Promise<boolean> => {
    if (isSyncing.value || !champions.length) {
      return false
    }

    isSyncing.value = true
    lastError.value = null

    try {
      const lists = await extraAssets.refreshWeekFreeChampions()
      const ids = lists?.aram

      if (ids && ids.length && applyResult(ids, champions)) {
        return true
      }

      lastError.value = 'request-failed'
      return false
    } catch (error: any) {
      lastError.value = error?.message ?? 'unknown-error'
      return false
    } finally {
      isSyncing.value = false
    }
  }

  /** 页面加载后自动执行一次同步（每个应用会话仅一次） */
  const ensureLoaded = async (champions: ChampionSimple[]) => {
    if (!champions.length) {
      return
    }

    if (initPromise) {
      await initPromise
    }

    if (autoSyncStarted) {
      return
    }

    autoSyncStarted = true
    await sync(champions)
  }

  return {
    state,
    hasRemote,
    isFromRemote,
    isSyncing,
    lastError,
    lastSyncedAt,
    buildIds,
    ensureLoaded,
    sync
  }
}
