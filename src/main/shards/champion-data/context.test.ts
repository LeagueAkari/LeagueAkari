import { describe, expect, it } from 'vitest'

import { resolveChampionDataSourceGateAvailability } from './context'

describe('champion data source feature gates', () => {
  it('enables all sources before the new gates are published', () => {
    expect(
      resolveChampionDataSourceGateAvailability({
        opggConfigured: false,
        qq101Configured: false,
        aramhexConfigured: false,
        opggEnabled: false,
        qq101Enabled: false,
        aramhexEnabled: false
      })
    ).toEqual({ opgg: true, qq101: true, aramhex: true })
  })

  it('can disable QQ101 after the source gates are published', () => {
    expect(
      resolveChampionDataSourceGateAvailability({
        opggConfigured: true,
        qq101Configured: false,
        aramhexConfigured: false,
        opggEnabled: true,
        qq101Enabled: false,
        aramhexEnabled: true
      })
    ).toEqual({ opgg: true, qq101: false, aramhex: true })
  })

  it('uses the remote evaluation after either source gate is published', () => {
    expect(
      resolveChampionDataSourceGateAvailability({
        opggConfigured: true,
        qq101Configured: true,
        aramhexConfigured: true,
        opggEnabled: false,
        qq101Enabled: true,
        aramhexEnabled: true
      })
    ).toEqual({ opgg: false, qq101: true, aramhex: true })
  })
})
