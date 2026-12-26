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

export const PURCHASE_STRATEGIES = ['in-order', 'max-count'] as const

export interface ShoppingList {
  championIds: number[]
  budget: number | null
  skipFree: boolean
  strategy: (typeof PURCHASE_STRATEGIES)[number]
}

export function createShoppingList(): ShoppingList {
  return { championIds: [], budget: null, skipFree: true, strategy: 'in-order' }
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

function selectInOrder(candidates: PlannedChampion[], limit: number) {
  const items: PlannedChampion[] = []
  let remaining = limit

  for (const champion of candidates) {
    if (champion.price > remaining) {
      break
    }

    items.push(champion)
    remaining -= champion.price
  }

  return items
}

function selectMaxCount(candidates: PlannedChampion[], limit: number) {
  // minCost[i][k] 表示从第 i 个英雄开始选 k 个的最低花费，每行只保留可负担的数量。
  const minCost = Array.from({ length: candidates.length + 1 }, () => [0])

  for (let i = candidates.length - 1; i >= 0; i--) {
    const next = minCost[i + 1]
    for (let k = 1; k <= next.length; k++) {
      const cost = Math.min(next[k] ?? Infinity, candidates[i].price + next[k - 1])
      if (cost > limit) {
        break
      }

      minCost[i].push(cost)
    }
  }

  // 只要后面仍能凑齐目标数量，就优先选当前英雄。
  let count = minCost[0].length - 1
  let remaining = limit

  return candidates.filter(({ price }, i) => {
    if (count === 0 || price + minCost[i + 1][count - 1] > remaining) {
      return false
    }

    remaining -= price
    count--
    return true
  })
}

export function planPurchases(
  offers: Map<number, ChampionOffer>,
  balance: number,
  list: ShoppingList
) {
  const limit = Math.min(balance, list.budget ?? balance)
  const candidates: PlannedChampion[] = []
  let selectionTotal = 0

  for (const id of new Set(list.championIds)) {
    const offer = offers.get(id)
    if (!offer || skipReason(offer, list.skipFree)) {
      continue
    }

    selectionTotal += offer.price
    candidates.push({
      id: offer.id,
      name: offer.name,
      price: offer.price,
      subInventoryType: offer.subInventoryType
    })
  }

  let items = candidates
  let shortfall: 'budget' | 'balance' | undefined
  const overLimitIds = new Set<number>()

  if (selectionTotal > limit) {
    shortfall = limit < balance ? 'budget' : 'balance'
    items =
      list.strategy === 'max-count'
        ? selectMaxCount(candidates, limit)
        : selectInOrder(candidates, limit)

    const selected = new Set(items.map((item) => item.id))
    for (const { id } of candidates) {
      if (!selected.has(id)) {
        overLimitIds.add(id)
      }
    }
  }

  const total = items.reduce((sum, item) => sum + item.price, 0)

  return { items, total, balance, shortfall, selectionTotal, overLimitIds }
}
