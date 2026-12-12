export type ColorMode = 'light' | 'dark'

export interface AkariResourceProviderValue {
  runtime: {
    readonly locale: string
    readonly colorMode: ColorMode
  }

  assets: {
    resolve(source: string): string | null
  }

  champions: {
    readonly ids: number[]
    roles(id: number): readonly string[]
    name(id: number): string
    icon(id: number): ChampionIconResource | null
    baseSplash(id: number): string | null
    searchKeywords(id: number): readonly string[]
    aramBalance(id: number): ChampionAramBalanceResource | null
  }

  queues: {
    name(id: number): string
  }

  maps: {
    name(id: number, context?: MapNameContext): string
  }

  items: {
    display(id: number): ItemDisplayResource | null
  }

  perks: {
    name(id: number): string
    display(id: number): PerkDisplayResource | null
  }

  perkStyles: {
    display(id: number): PerkStyleDisplayResource | null
  }

  summonerSpells: {
    name(id: number): string
    display(id: number): SummonerSpellDisplayResource | null
  }

  augments: {
    readonly rarities: ReadonlyMap<number, AugmentRarity>
    name(id: number): string
    display(id: number): AugmentDisplayResource | null
  }
}

export interface MapNameContext {
  gameModeMutators?: string[] | null
}

export interface ChampionIconResource {
  id: number
  iconPath: string
}

export interface ChampionAramBalanceResource {
  championId: number
  attackSpeed: number
  damageDealt: number
  damageTaken: number
  abilityHaste: number
  healing: number
  tenacity: number
  shieldAmount: number
  energyRegen: number
  areaOfEffectDamage: number
}

export interface ItemInlineResource {
  id: number
  name: string
  iconPath: string
}

export interface ItemDisplayResource {
  id: number
  name: string
  iconPath: string
  descriptionHtml: string
  price: number
  totalPrice: number
  from: ItemInlineResource[]
  to: ItemInlineResource[]
}

export interface PerkDisplayResource {
  id: number
  name: string
  iconPath: string
  longDescriptionHtml: string
  endOfGameStatDescriptions: string[]
}

export interface PerkStyleDisplayResource {
  id: number
  name: string
  iconPath: string
  tooltip: string
}

export interface SummonerSpellDisplayResource {
  id: number
  name: string
  iconPath: string
  description: string
  cooldown: number
  summonerLevel: number
}

export type AugmentRarity = 'kSilver' | 'kGold' | 'kPrismatic' | 'kBronze' | 'kEventChoice'

export interface AugmentDisplayResource {
  id: number
  name: string
  iconPath: string
  rarity: AugmentRarity
  tooltipHtml?: string
}
