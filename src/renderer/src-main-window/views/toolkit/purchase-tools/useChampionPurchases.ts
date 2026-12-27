import { useActivated } from '@renderer-shared/composables/useActivated'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { computed, ref, shallowRef, triggerRef, watch } from 'vue'

import { useSelfHostedLcuDataStore } from '@main-window/shards/self-hosted-lcu-data/store'

import type { PlannedChampion } from './plan'
import {
  type Catalog,
  type PurchaseJob,
  type PurchaseProgress,
  type PurchaseSummary,
  executePurchases,
  loadOffers
} from './purchase'
import { usePurchaseMessages } from './usePurchaseMessages'

export function useChampionPurchases() {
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
    if (!client.isLoggedIn || !active.value || job.value) {
      return
    }

    controller = new AbortController()
    const { signal } = controller
    const previousBalance = wallet.blueEssence

    job.value = 'loading'
    loadError.value = ''

    const result = await Promise.all([
      loadOffers(store, client.summoner.me!.summonerId, signal),
      mode === 'refresh' ? store.getBlueEssence({ signal }) : undefined
    ]).catch(() => undefined)

    if (signal.aborted) {
      return
    }

    job.value = undefined
    if (!result) {
      offers.value = undefined
      loadError.value = 'loadFailed'
      return
    }

    const [items, balance] = result
    offers.value = items

    // 刷新期间可能已收到钱包事件，保留较新的余额。
    if (balance && wallet.blueEssence === previousBalance) {
      wallet.setBlueEssence(balance.data.lol_blue_essence)
    }
  }

  const stop = () => {
    stopping.value = true
    controller?.abort()
  }

  const confirm = async () => {
    const order = review.value
    if (!order || !offers.value) {
      return
    }

    const purchasedOffers = offers.value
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

      purchasedOffers.get(champion.id)!.owned = true
      triggerRef(offers)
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

  watch([active, () => client.isLoggedIn], ([visible, loggedIn], _, onCleanup) => {
    review.value = undefined

    if (!loggedIn) {
      offers.value = undefined
      loadError.value = ''
      return
    }

    if (!visible) {
      return
    }

    void refresh('activate')

    onCleanup(() => {
      controller?.abort()

      if (job.value !== 'buying') {
        job.value = undefined
      }
    })
  })

  return {
    catalog,
    error,

    job,
    review,
    progress,
    stopping,

    refresh,
    confirm,
    stop
  }
}
