import type {
  ChampionAugment,
  ChampionDataDetails,
  ChampionDataMetadata,
  ChampionDataOverview,
  ChampionItemBuildSlot,
  ChampionOverviewItem,
  ChampionPerformance,
  ChampionRecommendationPerformance,
  ChampionSummonerSpellRecommendation
} from './types'

export interface AramHexFileInfo {
  sha256: string
  size: number
}

export interface AramHexLatest {
  bands: boolean
  files: Record<string, AramHexFileInfo>
  matches: number
  mode: string
  mode_label: string
  patch: string
  path: string
  schema_version: number
  seq: number
  snapshot_at: string
  window: {
    start: string
    end_exclusive: string
    time_field: string
    periods: unknown
  }
}

export interface AramHexHero {
  name: string
  title: string
  games: number
  wins: number
  win_rate: number
  pick_rate: number
  rank: number
}

export interface AramHexStat {
  games: number
  wins: number
  win_rate: number
  low_sample: boolean
}

export interface AramHexCoreBuild {
  games: number
  items: string[]
  ordered: boolean
  pick: number
  win: number
  wins: number
}

export interface AramHexMeta {
  patch?: string
  components?: {
    core?: {
      reused_from?: { patch?: string; seq?: number }
      hero_overrides?: Record<string, { patch?: string; build?: string; population?: string }>
    }
  }
}

export interface AramHexOverviewData {
  latest: AramHexLatest
  heroes: Record<string, AramHexHero>
}

export interface AramHexDetailsData extends AramHexOverviewData {
  heroAugments: Record<string, Record<string, AramHexStat>>
  heroSpells: Record<string, Record<string, AramHexStat>>
  heroItems: Record<string, Record<string, AramHexStat>>
  coreBuilds: Record<string, AramHexCoreBuild[]>
  meta: AramHexMeta
}

function metadata(data: AramHexOverviewData): ChampionDataMetadata {
  return {
    source: 'aramhex',
    mode: 'aram_mayhem',
    patch: data.latest.patch,
    dataDate: data.latest.snapshot_at,
    updatedAt: data.latest.snapshot_at
  }
}

function coreBuildsPatch(data: AramHexDetailsData, championId: number) {
  const core = data.meta?.components?.core

  const override = core?.hero_overrides?.[String(championId)]
  if (override?.patch) return override.patch

  if (core?.reused_from?.patch) return core.reused_from.patch

  return data.latest.patch
}

function heroPerformance(hero: AramHexHero): ChampionPerformance {
  return {
    games: hero.games,
    wins: hero.wins,
    winRate: hero.win_rate,
    pickRate: hero.pick_rate,
    banRate: null,
    kda: null,
    rank: hero.rank,
    rankChange: null,
    strengthTier: null,
    averagePlacement: null,
    firstPlaceRate: null
  }
}

function recommendation(stat: AramHexStat, hero: AramHexHero): ChampionRecommendationPerformance {
  return {
    games: stat.games,
    wins: stat.wins,
    winRate: stat.win_rate,
    pickRate: hero.games > 0 ? stat.games / hero.games : null,
    rank: null,
    averagePlacement: null,
    firstPlaceRate: null
  }
}

function withoutLowSample<T extends AramHexStat>(entries: Array<[string, T]>) {
  const usable = entries.filter(([, stat]) => !stat.low_sample)
  return usable.length ? usable : entries
}

function roundPercent(value: number) {
  return Math.round(value * 10000) / 100
}

export function adaptAramHexOverview(data: AramHexOverviewData): ChampionDataOverview {
  const champions: ChampionOverviewItem[] = Object.entries(data.heroes).map(([id, hero]) => ({
    championId: Number(id),
    position: 'none',
    performance: heroPerformance(hero),
    counterChampionIds: []
  }))

  champions.sort((a, b) => (a.performance.rank ?? Infinity) - (b.performance.rank ?? Infinity))

  return { metadata: metadata(data), sections: { champions } }
}

export function adaptAramHexDetails(
  data: AramHexDetailsData,
  championId: number
): ChampionDataDetails | null {
  const hero = data.heroes[String(championId)]
  if (!hero) return null

  const augments: ChampionAugment[] = withoutLowSample(
    Object.entries(data.heroAugments[String(championId)] ?? {})
  )
    .map(([id, stat]) => ({
      augmentId: Number(id),
      tier: null,
      rank: null,
      rankChange: null,
      performanceScore: roundPercent(stat.win_rate),
      performance: recommendation(stat, hero),
      popularity: hero.games > 0 ? roundPercent(stat.games / hero.games) : null,
      bestChampionIds: []
    }))
    .sort((a, b) => (b.performance.winRate ?? 0) - (a.performance.winRate ?? 0))

  const itemBuilds: ChampionItemBuildSlot[] = [
    {
      slot: 'last',
      options: withoutLowSample(Object.entries(data.heroItems[String(championId)] ?? {}))
        .map(([id, stat]) => {
          const itemIds = [Number(id)]

          return {
            itemIds,
            performance: recommendation(stat, hero)
          }
        })
        .sort((a, b) => (b.performance.winRate ?? 0) - (a.performance.winRate ?? 0))
    }
  ]

  const coreBuilds = (data.coreBuilds[String(championId)] ?? []).filter((build) =>
    build.items.some((id) => Number.isFinite(Number(id)))
  )

  if (coreBuilds.length) {
    itemBuilds.unshift({
      slot: 'core',
      options: coreBuilds.map((build) => {
        const itemIds = build.items.map((id) => Number(id)).filter((id) => Number.isFinite(id))

        return {
          itemIds,
          performance: {
            games: build.games,
            wins: build.wins,
            winRate: build.win,
            pickRate: build.pick,
            rank: null,
            averagePlacement: null,
            firstPlaceRate: null
          }
        }
      })
    })
  }

  const summonerSpells: ChampionSummonerSpellRecommendation[] = withoutLowSample(
    Object.entries(data.heroSpells[String(championId)] ?? {})
  )
    .map(([key, stat]) => ({
      spellIds: key
        .split('+')
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id)),
      performance: recommendation(stat, hero)
    }))
    .filter((item) => item.spellIds.length > 0)
    .sort((a, b) => (b.performance.winRate ?? 0) - (a.performance.winRate ?? 0))

  return {
    metadata: { ...metadata(data), coreBuildsPatch: coreBuildsPatch(data, championId) },
    championId,
    summary: {
      championId,
      position: 'none',
      performance: heroPerformance(hero),
      counterChampionIds: []
    },
    sections: {
      augments,
      itemBuilds,
      summonerSpells
    }
  }
}
