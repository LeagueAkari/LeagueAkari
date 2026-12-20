import type { AkariResourceProviderValue } from '@renderer-shared/providers/akari-resource'
import { championRanks } from '@shared/data-adapter/qq101/mayhem'
import { parseQq101ClassicTierList, parseQq101TierList } from '@shared/data-adapter/qq101/protocol'
import { describe, expect, it } from 'vitest'

import { projectRankings } from './rankings'

function response(payload: object) {
  return {
    code: 0,
    msg: '',
    errMsg: '',
    err_msg: '',
    result: 0,
    message: '',
    data: { _fieldValues: {}, result: JSON.stringify({ dtstatdate: '20261113', ...payload }) }
  }
}
const resources = {
  champions: { roles: (id: number) => (id <= 10 ? ['mage'] : ['tank']) },
  augments: { rarities: new Map() }
} as unknown as AkariResourceProviderValue

describe('QQ101 rankings projection', () => {
  it('keeps each Rift lane and the original Classic resource identity', () => {
    const data = parseQq101TierList(
      response({
        datadetails: '1_103_T1_MIDDLE_52_10_1__0_0_0#2_103_T3_TOP_48_1_1__-1_0_0'
      }),
      '16.19'
    )
    const rows = projectRankings({ mode: 'ranked', data }, 'all', resources)
    expect(new Set(rows.map((row) => row.key)).size).toBe(2)
    const classic = parseQq101ClassicTierList(
      response({ tierscore_top_hero_list: '1|60103|52|10|1|T1|0' }),
      'all'
    )
    expect(projectRankings({ mode: 'classic', data: classic }, 'all', resources)[0].ids).toEqual([
      60103
    ])
  })

  it('filters Mayhem champions without recalculating the server tier or rank', () => {
    const data = championRanks('1_157_S_58.91_3312904_1.16_3048#2_4_A_56.55_3239842_1.18_0').map(
      (row) => ({ ...row, change: null })
    )

    expect(
      projectRankings({ mode: 'aram_mayhem', board: 'champions', data }, 'mage', resources)
    ).toMatchObject([{ ids: [4], rank: 2, tier: 'T1' }])
  })
})
