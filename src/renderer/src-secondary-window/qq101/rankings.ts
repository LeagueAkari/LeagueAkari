import type { AkariResourceProviderValue } from '@renderer-shared/providers/akari-resource'
import type { Qq101ChampionDataOverview } from '@secondary-window/shards/champion-data/qq101/types'

interface RankingBase {
  key: string
  ids: number[]
  rank: number | null
  change: number | null
  winRate: number | null
  pickRate: number | null
  banRate?: number | null
  tier?: string | null
  position?: string
  rarity?: string | null
  reliable?: number
}

export type RankingRow = RankingBase &
  (
    | { kind: 'augment' }
    | { kind: 'item' }
    | { kind: 'pair' }
    | {
        kind: 'champion'
        info:
          | { mode: 'ranked'; isHot: boolean; counterIds: number[] }
          | { mode: 'classic' | 'aram' | 'aram_mayhem' }
      }
  )

// QQ101 装备梯队按当前分类的榜单名次划分。
function itemTier(rank: number, total: number) {
  const thresholds = [0.04, 0.15, 0.3, 0.4]
  const tier = thresholds.findIndex((rate) => rank <= Math.max(1, Math.round(total * rate)))

  return 'T' + (tier === -1 ? 4 : tier)
}

export function projectRankings(
  overview: Qq101ChampionDataOverview | null,
  role: string,
  resources: AkariResourceProviderValue
): RankingRow[] {
  if (!overview) {
    return []
  }

  if (overview.mode === 'aram_mayhem' && overview.board === 'synergies') {
    return overview.data.synergies.map((row) => ({
      key: row.champions
        .map((hero) => hero.championId)
        .sort((a, b) => a - b)
        .join(':'),
      ids: row.champions.map((hero) => hero.championId),
      kind: 'pair',
      rank: row.rank,
      change: null,
      winRate: row.winRate,
      pickRate: row.pickRate
    }))
  }

  if (overview.mode === 'aram_mayhem') {
    return overview.data
      .filter(
        (row) =>
          overview.board !== 'champions' ||
          role === 'all' ||
          resources.champions.roles(row.id).includes(role)
      )
      .map((row): RankingRow => {
        const common = {
          key: String(row.id),
          ids: [row.id],
          rank: row.rank,
          change: row.change,
          winRate: row.winRate,
          pickRate: row.pickRate
        }

        if ('strengthTier' in row) {
          return {
            ...common,
            kind: 'champion',
            info: { mode: 'aram_mayhem' },
            tier: row.strengthTier
          }
        }

        if ('rarity' in row) {
          return { ...common, kind: 'augment', rarity: row.rarity, reliable: row.reliable }
        }

        return {
          ...common,
          kind: 'item',
          reliable: row.reliable,
          tier: itemTier(row.rank, overview.data.length)
        }
      })
  }

  if (overview.mode === 'ranked' || overview.mode === 'classic') {
    return overview.data.champions.map((row) => ({
      key: `${row.championId}:${row.position}`,
      ids: ['classicChampionId' in row ? row.classicChampionId : row.championId],
      kind: 'champion' as const,
      info:
        'isHot' in row
          ? { mode: 'ranked' as const, isHot: row.isHot, counterIds: row.counterChampionIds }
          : { mode: 'classic' as const },
      rank: row.rank,
      change: row.rankChange,
      tier: row.strengthTier,
      position: row.position,
      winRate: row.winRate,
      pickRate: row.pickRate,
      banRate: row.banRate
    }))
  }

  return overview.data.champions
    .filter((row) => role === 'all' || resources.champions.roles(row.championId).includes(role))
    .map((row) => ({
      key: String(row.championId),
      ids: [row.championId],
      kind: 'champion',
      info: { mode: 'aram' },
      rank: row.rank,
      change: row.rankChange,
      winRate: row.winRate,
      pickRate: row.pickRate
    }))
}
