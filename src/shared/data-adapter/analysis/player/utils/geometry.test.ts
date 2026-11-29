import { describe, expect, it } from 'vitest'

import { BLUE_SIDE_CAMPS, RED_SIDE_CAMPS } from '../constants'
import { classifyGankLane, classifyMapZone, detectStartCamp } from './geometry'

describe('classifyMapZone', () => {
  it('上路三角草附近 → top', () => {
    expect(classifyMapZone(2000, 12500)).toBe('top')
  })

  it('下路三角草附近 → bot', () => {
    expect(classifyMapZone(12500, 2000)).toBe('bot')
  })

  it('中路中央 → mid', () => {
    expect(classifyMapZone(7410, 7440)).toBe('mid')
  })

  it('按对角线将兵线外的野区坐标划入上半区或下半区', () => {
    expect(classifyMapZone(3830, 7880)).toBe('top')
    expect(classifyMapZone(7880, 3830)).toBe('bot')
  })
})

describe('classifyGankLane', () => {
  it('上路一塔击杀位置 → top', () => {
    expect(classifyGankLane(1500, 10500)).toBe('top')
  })

  it('下路一塔击杀位置 → bot', () => {
    expect(classifyGankLane(10500, 1500)).toBe('bot')
  })

  it('中路一塔击杀位置 → mid', () => {
    expect(classifyGankLane(7000, 8000)).toBe('mid')
  })

  it('远离兵线的野区位置（如蓝方蓝buff）→ null', () => {
    expect(classifyGankLane(3830, 7880)).toBeNull()
  })

  it('靠近兵线但位置模糊的河道路口 → null', () => {
    expect(classifyGankLane(1000, 1000)).toBeNull()
  })
})

describe('detectStartCamp', () => {
  it('蓝方打野在红buff起手（位置微偏） → red/blue', () => {
    const camp = BLUE_SIDE_CAMPS.find((c) => c.camp === 'red')!
    const result = detectStartCamp(camp.x + 200, camp.y - 200)
    expect(result).toEqual({ camp: 'red', side: 'blue' })
  })

  it('红方打野在红buff起手 → red/red', () => {
    const camp = RED_SIDE_CAMPS.find((c) => c.camp === 'red')!
    const result = detectStartCamp(camp.x, camp.y)
    expect(result).toEqual({ camp: 'red', side: 'red' })
  })
})
