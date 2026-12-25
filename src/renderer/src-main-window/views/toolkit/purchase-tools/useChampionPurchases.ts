import { useActivated } from '@renderer-shared/composables/useActivated'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { computed, ref, shallowRef, triggerRef, watch } from 'vue'

import { useSelfHostedLcuDataStore } from '@main-window/shards/self-hosted-lcu-data/store'

import { type PlannedChampion, type ShoppingList, planPurchases } from './plan'
import {
  type Catalog,
  type PurchaseJob,
  type PurchaseProgress,
  type PurchaseSummary,
  executePurchases,
  loadOffers
} from './purchase'
import { usePurchaseMessages } from './usePurchaseMessages'

export function useChampionPurchases(list: ShoppingList) {
  const { store } = useInstance(LeagueClientRenderer).api
  const client = useLeagueClientStore()
  const wallet = useSelfHostedLcuDataStore()
  const { showResult } = usePurchaseMessages()
  const active = useActivated()

  const offers = shallowRef<Catalog['offers']>()
  const loadError = ref('')

  const job = ref<PurchaseJob>()
  const review = shallowRef<PurchaseSummary>()
  const progress = shallowRef<PurchaseProgress>()
  const stopping = ref(false)
  let controller: AbortController | undefined

  const busy = computed(() => !!job.value || !!review.value)
  const account = computed(() => (client.isConnected ? client.summoner.me : null))

  const catalog = computed<Catalog | undefined>(() => {
    if (!offers.value || wallet.blueEssence === null) {
      return undefined
    }

    return { offers: offers.value, balance: wallet.blueEssence }
  })

  const error = computed(() => {
    if (loadError.value || !wallet.blueEssenceStale) {
      return loadError.value
    }

    return wallet.blueEssence === null ? 'loadFailed' : 'balanceFailed'
  })

  const refresh = async (mode: 'activate' | 'refresh' = 'refresh') => {
    const me = account.value
    if (!me || !active.value || busy.value) {
      return
    }

    controller = new AbortController()
    const { signal } = controller
    const previousBalance = wallet.blueEssence

    job.value = 'loading'
    loadError.value = ''

    try {
      const [result, balance] = await Promise.all([
        loadOffers(store, me.summonerId, signal),
        mode === 'refresh' ? store.getBlueEssence({ signal }) : undefined
      ])

      signal.throwIfAborted()
      offers.value = result

      // 刷新期间可能已收到钱包事件，保留较新的余额。
      if (balance && wallet.blueEssence === previousBalance) {
        wallet.setBlueEssence(balance.data.lol_blue_essence)
      }
    } catch {
      if (!signal.aborted) {
        offers.value = undefined
        loadError.value = 'loadFailed'
      }
    } finally {
      if (controller.signal === signal) {
        job.value = undefined
      }
    }
  }

  const openReview = () => {
    if (!catalog.value || busy.value) {
      return
    }

    const plan = planPurchases(catalog.value.offers, catalog.value.balance, list)
    if (plan.items.length) {
      review.value = plan
    }
  }

  const stop = () => {
    stopping.value = true
    controller?.abort()
  }

  const confirm = async () => {
    const order = review.value
    if (!order?.items.length || job.value || !active.value) {
      return
    }

    review.value = undefined
    controller = new AbortController()
    job.value = 'buying'

    let count = 0
    let spent = 0

    const onProgress = (value: PurchaseProgress) => {
      progress.value = value
    }

    const onPurchased = (champion: PlannedChampion) => {
      count++
      spent += champion.price

      const offer = offers.value?.get(champion.id)
      if (offer) {
        offer.owned = true
        triggerRef(offers)
      }
    }

    try {
      const result = await executePurchases(
        store,
        order,
        controller.signal,
        onProgress,
        onPurchased
      )

      showResult(result, count, spent)
    } finally {
      progress.value = undefined
      stopping.value = false
      job.value = undefined

      if (!offers.value) {
        void refresh('activate')
      }
    }
  }

  watch(
    [active, () => account.value?.puuid, () => account.value?.summonerId, () => client.auth?.pid],
    ([visible, puuid, summonerId, pid], [, oldPuuid, oldSummonerId, oldPid], onCleanup) => {
      review.value = undefined

      // 仅在账号或客户端切换时清空列表，避免切换标签页时列表提前消失。
      if (puuid !== oldPuuid || summonerId !== oldSummonerId || pid !== oldPid) {
        offers.value = undefined
        loadError.value = ''
      }

      if (!visible || !puuid) {
        return
      }

      void refresh('activate')

      onCleanup(() => {
        controller?.abort()

        if (job.value !== 'buying') {
          job.value = undefined
        }
      })
    },
    { immediate: true, flush: 'sync' }
  )

  return {
    account,
    catalog,
    error,

    job,
    review,
    progress,
    stopping,

    refresh,
    openReview,
    confirm,
    stop
  }
}
