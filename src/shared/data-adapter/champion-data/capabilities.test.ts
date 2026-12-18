import { describe, expect, it } from 'vitest'

import { getChampionDataCapability, supportsChampionDataFeature } from './capabilities'

describe('champion data capabilities', () => {
  it('exposes the filters actually supported by each source', () => {
    expect(getChampionDataCapability('opgg', 'ranked')?.filters).toEqual([
      'region',
      'patch',
      'tier',
      'position'
    ])
    expect(getChampionDataCapability('qq101', 'ranked')?.filters).toEqual([
      'patch',
      'tier',
      'position'
    ])
    expect(getChampionDataCapability('opgg', 'aram_mayhem')?.filters).toEqual([])
    expect(getChampionDataCapability('opgg', 'arena')?.filters).toEqual(['region', 'patch'])
    expect(getChampionDataCapability('qq101', 'aram_mayhem')?.filters).toEqual([])
    expect(getChampionDataCapability('qq101', 'classic')?.filters).toEqual(['position'])
    expect(getChampionDataCapability('aramhex', 'aram_mayhem')?.filters).toEqual([])
    expect(getChampionDataCapability('aramhex', 'ranked')).toBeNull()
  })

  it('does not advertise regular ARAM or ranked builds for QQ101 Mayhem', () => {
    expect(getChampionDataCapability('qq101', 'aram')).toBeNull()
    expect(supportsChampionDataFeature('qq101', 'aram_mayhem', 'champion-augments')).toBe(true)
    expect(supportsChampionDataFeature('qq101', 'aram_mayhem', 'item-builds')).toBe(false)
    expect(supportsChampionDataFeature('opgg', 'aram_mayhem', 'item-builds')).toBe(false)
    expect(supportsChampionDataFeature('qq101', 'classic', 'champion-overview')).toBe(true)
    expect(supportsChampionDataFeature('qq101', 'classic', 'champion-summary')).toBe(false)
  })

  it('advertises item and spell win rates for AramHex Mayhem', () => {
    expect(supportsChampionDataFeature('aramhex', 'aram_mayhem', 'champion-overview')).toBe(true)
    expect(supportsChampionDataFeature('aramhex', 'aram_mayhem', 'champion-augments')).toBe(true)
    expect(supportsChampionDataFeature('aramhex', 'aram_mayhem', 'item-builds')).toBe(true)
    expect(supportsChampionDataFeature('aramhex', 'aram_mayhem', 'summoner-spells')).toBe(true)
  })
})
