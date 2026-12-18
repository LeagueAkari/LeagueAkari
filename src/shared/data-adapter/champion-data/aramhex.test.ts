import { describe, expect, it } from 'vitest'

import { type AramHexDetailsData, adaptAramHexDetails, adaptAramHexOverview } from './aramhex'

function createData(overrides: Partial<AramHexDetailsData> = {}): AramHexDetailsData {
  return {
    latest: {
      bands: false,
      files: {},
      matches: 1000,
      mode: 'aram_mayhem',
      mode_label: '海克斯大乱斗',
      patch: '16.23',
      path: 'patches/16.23/normal',
      schema_version: 1,
      seq: 1,
      snapshot_at: '2026-11-26T09:00:00+08:00',
      window: {
        start: '2026-11-24T17:00:00+08:00',
        end_exclusive: '2026-11-26T09:00:00+08:00',
        time_field: 'game_end',
        periods: null
      }
    },
    heroes: {
      '103': {
        name: 'Ahri',
        title: '',
        games: 100,
        wins: 55,
        win_rate: 0.55,
        pick_rate: 0.1,
        rank: 2
      },
      '1': {
        name: 'Annie',
        title: '',
        games: 50,
        wins: 30,
        win_rate: 0.6,
        pick_rate: 0.05,
        rank: 1
      }
    },
    heroAugments: {},
    heroSpells: {},
    heroItems: {},
    coreBuilds: {},
    meta: {},
    ...overrides
  }
}

describe('AramHex champion data adapter', () => {
  it('maps the overview and sorts champions by win rate rank', () => {
    const overview = adaptAramHexOverview(createData())

    expect(overview.metadata).toEqual({
      source: 'aramhex',
      mode: 'aram_mayhem',
      patch: '16.23',
      dataDate: '2026-11-26T09:00:00+08:00',
      updatedAt: '2026-11-26T09:00:00+08:00'
    })
    expect(overview.sections.champions.map((item) => item.championId)).toEqual([1, 103])
    expect(overview.sections.champions[0].performance).toMatchObject({
      games: 50,
      wins: 30,
      winRate: 0.6,
      rank: 1
    })
  })

  it('maps augments, items and spells with win rate ordering', () => {
    const details = adaptAramHexDetails(
      createData({
        heroAugments: {
          '103': {
            '10': { games: 100, wins: 70, win_rate: 0.7, low_sample: false },
            '11': { games: 100, wins: 60, win_rate: 0.6, low_sample: false },
            '12': { games: 2, wins: 2, win_rate: 1, low_sample: true }
          }
        },
        heroItems: {
          '103': {
            '6655': { games: 50, wins: 30, win_rate: 0.6, low_sample: false },
            '3020': { games: 40, wins: 20, win_rate: 0.5, low_sample: false }
          }
        },
        heroSpells: {
          '103': {
            '4+32': { games: 60, wins: 36, win_rate: 0.6, low_sample: false },
            '4+14': { games: 40, wins: 20, win_rate: 0.5, low_sample: false }
          }
        }
      }),
      103
    )

    expect(details).not.toBeNull()
    expect(details!.sections.augments?.map((item) => item.augmentId)).toEqual([10, 11])
    expect(details!.sections.augments?.[0].performanceScore).toBeCloseTo(70)
    expect(details!.sections.augments?.[0].popularity).toBeCloseTo(100)
    expect(details!.sections.itemBuilds?.[0].slot).toBe('last')
    expect(details!.sections.itemBuilds?.[0].options.map((item) => item.itemIds)).toEqual([
      [6655],
      [3020]
    ])
    expect(details!.sections.summonerSpells?.[0].spellIds).toEqual([4, 32])
  })

  it('falls back to low sample entries when nothing else is available', () => {
    const details = adaptAramHexDetails(
      createData({
        heroItems: {
          '103': {
            '6655': { games: 1, wins: 1, win_rate: 1, low_sample: true }
          }
        }
      }),
      103
    )

    expect(details!.sections.itemBuilds?.[0].options.map((item) => item.itemIds)).toEqual([[6655]])
  })

  it('returns null for champions missing from the dataset', () => {
    expect(adaptAramHexDetails(createData(), 999)).toBeNull()
  })

  it('maps core three-item builds and reports the patch they come from', () => {
    const details = adaptAramHexDetails(
      createData({
        coreBuilds: {
          '103': [
            {
              items: ['3118', '4645', '3089'],
              ordered: true,
              games: 54876,
              wins: 28211,
              win: 0.514,
              pick: 0.07
            }
          ]
        },
        meta: {
          components: {
            core: {
              reused_from: { patch: '16.22' },
              hero_overrides: { '517': { patch: '16.23' } }
            }
          }
        }
      }),
      103
    )

    expect(details!.metadata.coreBuildsPatch).toBe('16.22')
    const core = details!.sections.itemBuilds?.find((slot) => slot.slot === 'core')
    expect(core?.options[0].itemIds).toEqual([3118, 4645, 3089])
    expect(core?.options[0].performance).toMatchObject({
      games: 54876,
      wins: 28211,
      winRate: 0.514,
      pickRate: 0.07
    })
  })

  it('uses the per-champion core build patch override when present', () => {
    const details = adaptAramHexDetails(
      createData({
        meta: {
          components: {
            core: {
              reused_from: { patch: '16.22' },
              hero_overrides: { '103': { patch: '16.23' } }
            }
          }
        }
      }),
      103
    )

    expect(details!.metadata.coreBuildsPatch).toBe('16.23')
  })

  it('falls back to the snapshot patch when the core build component is absent', () => {
    const details = adaptAramHexDetails(createData(), 103)

    expect(details!.metadata.coreBuildsPatch).toBe('16.23')
  })
})
