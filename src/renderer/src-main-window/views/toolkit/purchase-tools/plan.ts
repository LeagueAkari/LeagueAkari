import type { ChampionEntitlement, ChampionInventoryItem } from '@shared/types/league-client/store'

export interface ChampionOffer extends PlannedChampion {
  owned: boolean
  free: boolean
}

export interface PlannedChampion {
  id: number
  name: string
  price: number
  subInventoryType: string
}

export interface ShoppingList {
  championIds: number[]
  budget: number | null
  skipFree: boolean
}

export function permanentIds(inventory: ChampionInventoryItem[]) {
  return new Set(
    inventory
      .filter(
        (item) =>
          (item.owned || item.ownershipType === 'OWNED') &&
          !item.rental &&
          !item.f2p &&
          !item.loyalty
      )
      .map((item) => item.itemId)
  )
}

export function freeAccess(champions: ChampionEntitlement[]) {
  return new Set(
    champions
      .filter(
        ({ freeToPlay, ownership }) =>
          freeToPlay || ownership.loyaltyReward || ownership.xboxGPReward || ownership.rental.rented
      )
      .map(({ id }) => id)
  )
}

export function skipReason(offer: ChampionOffer | undefined, skipFree: boolean) {
  if (offer?.owned) {
    return 'owned'
  }

  return skipFree && offer?.free ? 'skipped' : undefined
}

export function byPrice(a: ChampionOffer, b: ChampionOffer) {
  return a.price - b.price || a.id - b.id
}

export function planPurchases(
  offers: Map<number, ChampionOffer>,
  balance: number,
  list: ShoppingList
) {
  const limit = Math.min(balance, list.budget ?? balance)
  const items: PlannedChampion[] = []
  const overLimitIds = new Set<number>()

  let selectionTotal = 0
  let total = 0
  let shortfall: 'budget' | 'balance' | undefined

  for (const id of new Set(list.championIds)) {
    const offer = offers.get(id)
    if (!offer || skipReason(offer, list.skipFree)) {
      continue
    }

    // 继续统计整份名单的总价，实际购买在第一个超出限额的英雄前截止。
    selectionTotal += offer.price
    if (selectionTotal > limit) {
      overLimitIds.add(id)
      shortfall = limit < balance ? 'budget' : 'balance'
      continue
    }

    total = selectionTotal
    items.push({
      id: offer.id,
      name: offer.name,
      price: offer.price,
      subInventoryType: offer.subInventoryType
    })
  }

  return { items, total, balance, shortfall, selectionTotal, overLimitIds }
}
