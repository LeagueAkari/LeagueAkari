import { describe, expect, it } from 'vitest'

import { avgIfAllNonNull, avgOrNull, avgOrZero } from './math'

describe('avgOrZero', () => {
  it('空样本（玩家无有效对局）→ 0', () => {
    expect(avgOrZero([])).toBe(0)
  })

  it('5 场 KDA：3.5, 2.0, 4.0, 1.5, 5.0 → 3.2', () => {
    expect(avgOrZero([3.5, 2.0, 4.0, 1.5, 5.0])).toBeCloseTo(3.2)
  })
})

describe('avgOrNull', () => {
  it('无首龙时间样本 → null（表示没有数据）', () => {
    expect(avgOrNull([])).toBeNull()
  })

  it('多场首龙时间：510s, 600s, 480s → 530s ≈ 8:50', () => {
    expect(avgOrNull([510, 600, 480])).toBeCloseTo(530)
  })
})

describe('avgIfAllNonNull', () => {
  it('LCU 未提供对局详情 → null', () => {
    expect(avgIfAllNonNull([])).toBeNull()
  })

  it('所有对局都有 timeline 详情，取平均', () => {
    // 3 场对局的场均伤害百分比
    expect(avgIfAllNonNull([0.22, 0.28, 0.25])).toBeCloseTo(0.25)
  })

  it('部分对局缺少 timeline（null）→ 整体返回 null', () => {
    // 假设第 2 场对局的 details 为 null
    expect(avgIfAllNonNull([0.22, null, 0.25])).toBeNull()
  })
})
