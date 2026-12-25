export interface GiftableFriend {
  friendsSince: string
  nick: string
  oldFriends: boolean
  summonerId: number
}

export interface ChampionCatalogItem {
  inventoryType: string
  itemId: number
  subInventoryType: string | null
  prices: { currency: string; cost: number }[]
  localizations: Record<string, { name: string }>
}

export interface ChampionInventoryItem {
  itemId: number
  owned: boolean
  ownershipType: string
  rental: boolean
  f2p: boolean
  loyalty: boolean
}

export interface ChampionEntitlement {
  id: number
  freeToPlay: boolean
  ownership: {
    loyaltyReward: boolean
    xboxGPReward: boolean
    rental: { rented: boolean }
  }
}

export interface ChampionPurchaseKey {
  inventoryType: 'CHAMPION'
  itemId: number
  subInventoryType: string
}

export interface ChampionPurchaseResponse {
  transactions: { transactionId: string; itemKey: ChampionPurchaseKey }[]
  useRMSConfirmation: boolean
}
