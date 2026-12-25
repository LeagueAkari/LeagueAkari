import type { StoreHttpApi } from '@shared/http-api-axios-helper/league-client/store'

import {
  type ChampionOffer,
  type PlannedChampion,
  freeAccess,
  permanentIds,
  type planPurchases
} from './plan'

export interface Catalog {
  offers: Map<number, ChampionOffer>
  balance: number
}

export type PurchaseSummary = ReturnType<typeof planPurchases>

export type PurchaseJob = 'loading' | 'buying'

export interface PurchaseProgress {
  order: PurchaseSummary
  champion: PlannedChampion
  current: number
}

export async function loadOffers(store: StoreHttpApi, summonerId: number, signal: AbortSignal) {
  const [catalog, inventory, entitlements] = await Promise.all([
    store.getChampionCatalog({ signal }),
    store.getChampionInventory({ signal }),
    store.getChampionEntitlements(summonerId, { signal })
  ])

  const owned = permanentIds(inventory.data)
  const free = freeAccess(entitlements.data)
  const offers = new Map<number, ChampionOffer>()

  for (const item of catalog.data) {
    if (item.inventoryType !== 'CHAMPION' || item.itemId <= 0) {
      continue
    }

    const price = item.prices.find((price) => price.currency === 'IP')
    if (!price) {
      continue
    }

    const id = item.itemId
    offers.set(id, {
      id,
      name: Object.values(item.localizations)[0]?.name || String(id),
      subInventoryType: item.subInventoryType ?? '',
      price: price.cost,
      owned: owned.has(id),
      free: free.has(id)
    })
  }

  if (!offers.size) {
    throw new Error('Empty champion catalog')
  }

  return offers
}

export async function executePurchases(
  store: StoreHttpApi,
  order: PurchaseSummary,
  signal: AbortSignal,
  onProgress: (progress: PurchaseProgress) => void,
  onPurchased: (champion: PlannedChampion) => void
) {
  for (const [index, champion] of order.items.entries()) {
    if (signal.aborted) {
      return 'stopped'
    }

    onProgress({ order, champion, current: index + 1 })

    // 停止只影响后续购买，已发出的请求仍需等待结果。
    try {
      await store.purchaseChampionWithBlueEssence(
        {
          inventoryType: 'CHAMPION',
          itemId: champion.id,
          subInventoryType: champion.subInventoryType
        },
        champion.price
      )
    } catch {
      return 'failed'
    }

    onPurchased(champion)
  }

  return 'completed'
}
