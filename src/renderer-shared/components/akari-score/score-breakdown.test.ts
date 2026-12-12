import type { AkariScore } from '@shared/data-adapter/analysis/player'
import { describe, expect, it } from 'vitest'

import { getAkariScoreBreakdownItems } from './score-breakdown'

describe('getAkariScoreBreakdownItems', () => {
  it('scales score components to their maximum and clamps progress at both ends', () => {
    const score: AkariScore = {
      kdaScore: 0.5,
      winRateScore: -2,
      dmgScore: 12,
      dmgTakenScore: 8,
      healingScore: 4,
      csScore: 1,
      goldScore: 4,
      participationScore: 4,
      visionScore: 4,
      total: 32,
      maxScore: 17,
      outstanding: false,
      extraordinary: false
    }

    const items = getAkariScoreBreakdownItems(score)

    expect(items.find((item) => item.key === 'kdaScore')).toMatchObject({
      value: 0.5,
      progressPercentage: 50
    })
    expect(items.reduce((sum, item) => sum + (item.max ?? 0), 0)).toBe(score.maxScore)
    expect(items.find((item) => item.key === 'winRateScore')?.progressPercentage).toBe(0)
    expect(items.find((item) => item.key === 'dmgScore')?.progressPercentage).toBe(100)
  })
})
