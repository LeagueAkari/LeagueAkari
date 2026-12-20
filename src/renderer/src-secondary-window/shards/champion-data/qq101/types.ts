import type { MayhemItemType, MayhemKind, MayhemRarity } from '@shared/data-adapter/qq101/mayhem'
import type { Qq101AkariData } from '@shared/data-adapter/qq101/protocol'
import type { MayhemDataSource } from '@shared/data-sources/qq101/mayhem'
import type { Qq101PairQuery } from '@shared/http-api-axios-helper/qq101'
import type { CurrentGamePage } from '@shared/shards/champion-data/automation'
import type { Qq101ChampionDataPreferences } from '@shared/types/champion-data'

export type Qq101OverviewQuery = Qq101ChampionDataPreferences &
  (
    | { mode: 'ranked'; patch: string }
    | { mode: 'aram_mayhem'; patch: string | null }
    | { mode: 'classic' | 'aram'; patch: null }
  )

export type Qq101HeroQuery =
  | { mode: 'ranked'; patch: string; tier: number; position: string | null }
  | { mode: 'aram_mayhem'; patch: string; kind: MayhemKind }

export type Qq101CurrentGameQuery =
  Omit<Extract<Qq101HeroQuery, { mode: 'ranked' }>, 'patch'> | { mode: 'aram_mayhem' }

export interface Qq101Page {
  currentGame?: CurrentGamePage<Qq101CurrentGameQuery>
  id: string
  entityId: number
  query: Qq101HeroQuery | null
  view: Qq101DetailView | null
  modeChange: { status: 'idle' | 'loading' } | { status: 'error'; message: string }
}

export type Qq101PatchList = Qq101AkariData<'patches'>

export type Qq101RankedOverviewData = Qq101AkariData<'ranked'>

export type Qq101ClassicOverviewData = Qq101AkariData<'classic'>

type MayhemData<K extends keyof MayhemDataSource> = Awaited<ReturnType<MayhemDataSource[K]>>
export type MayhemRankData = MayhemData<'champions' | 'items' | 'augments'>[number]
export type MayhemRank = MayhemRankData & {
  change: number | null
}

export type MayhemSectionKey = Exclude<keyof MayhemDataSource, 'champions' | 'items' | 'augments'>

type MayhemSections<K extends MayhemSectionKey> = {
  [P in K | 'summary']: Qq101Section<MayhemData<P>>
}

export type MayhemView = {
  mode: 'aram_mayhem'
  patch: string
  entityId: number
} & (
  | {
      kind: 'champion'
      stage: number | 'all'
      sections: MayhemSections<
        'heroAugments' | 'heroItems' | 'combos' | 'relations' | 'spells' | 'weapons'
      >
    }
  | {
      kind: 'augment'
      sections: MayhemSections<'augmentHeroes' | 'timing' | 'relatives' | 'confront'>
    }
  | { kind: 'item'; sections: MayhemSections<'itemHeroes'> }
)

export type Qq101MayhemSynergyData = Qq101AkariData<'pairs'>

export type Qq101Section<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'empty' }
  | { status: 'error'; message: string }

export interface Qq101RiftSections {
  positions: Qq101AkariData<'positions'>
  matchups: Qq101AkariData<'matchups'>
  synergies: Qq101AkariData<'synergies'>
  summonerSpells: Qq101AkariData<'spells'>
  skillOrder: Qq101AkariData<'skills'>
  build: Qq101AkariData<'build'>
  runes: Qq101AkariData<'runes'>
  trend: Qq101AkariData<'trend'>
  tierStats: Qq101AkariData<'tiers'>
  durations: Qq101AkariData<'durations'>
  jungle: Qq101AkariData<'jungle'>
}

export type Qq101RiftSectionKey = keyof Qq101RiftSections

export type Qq101DetailSectionKey = Qq101RiftSectionKey | MayhemSectionKey

export type Qq101DetailView =
  | {
      mode: 'ranked'
      championId: number
      position: string | null
      patch: string
      tier: number
      sections: { [K in Qq101RiftSectionKey]: Qq101Section<Qq101RiftSections[K]> }
    }
  | MayhemView

export type Qq101ChampionDataOverview =
  | { mode: 'ranked'; data: Qq101RankedOverviewData }
  | { mode: 'classic'; data: Qq101ClassicOverviewData }
  | { mode: 'aram'; data: Qq101AkariData<'aram'> }
  | { mode: 'aram_mayhem'; board: 'champions' | 'augments' | 'items'; data: MayhemRank[] }
  | { mode: 'aram_mayhem'; board: 'synergies'; data: Qq101MayhemSynergyData }

export type Qq101MayhemBoard =
  | { board: 'champions' }
  | { board: 'augments'; rarity: MayhemRarity }
  | { board: 'items'; itemType: MayhemItemType }
  | { board: 'synergies'; query: Qq101PairQuery }

export type RankingBoard = Qq101MayhemBoard['board']
