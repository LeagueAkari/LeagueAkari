import type {
  AramHexDetailsData,
  AramHexLatest,
  AramHexOverviewData
} from '@shared/data-adapter/champion-data/aramhex'
import type { AramHexHttpApiAxiosHelper } from '@shared/http-api-axios-helper/aramhex'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

import type { AkariLogger } from '../logger-factory'
import { ChampionDataAramHexLoader } from './aramhex-loader'

function createLatest(seq: number): AramHexLatest {
  return {
    bands: false,
    files: {},
    matches: 1000,
    mode: 'aram_mayhem',
    mode_label: '娴峰厠鏂ぇ涔辨枟',
    patch: '16.23',
    path: 'patches/16.23/normal',
    schema_version: 1,
    seq,
    snapshot_at: '2026-12-01T18:00:00+08:00',
    window: {
      start: '2026-11-24T17:00:00+08:00',
      end_exclusive: '2026-12-01T18:00:00+08:00',
      time_field: 'game_end',
      periods: null
    }
  }
}

function createOverview(seq = 24): AramHexOverviewData {
  return {
    latest: createLatest(seq),
    heroes: {
      '1': {
        name: 'Annie',
        title: '',
        games: 50,
        wins: 30,
        win_rate: 0.6,
        pick_rate: 0.05,
        rank: 1
      }
    }
  }
}

function createDetails(seq = 24): AramHexDetailsData {
  return {
    ...createOverview(seq),
    heroAugments: {},
    heroSpells: {},
    heroItems: {},
    coreBuilds: {},
    meta: {}
  }
}

function setup(directory: string, api: Partial<AramHexHttpApiAxiosHelper>) {
  const logger = { warn: vi.fn() }
  const loader = new ChampionDataAramHexLoader(
    logger as unknown as AkariLogger,
    api as AramHexHttpApiAxiosHelper,
    directory
  )
  return { loader, logger }
}

describe('ChampionDataAramHexLoader', () => {
  it('keeps a disk snapshot and serves it when the network request fails', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'akari-aramhex-'))
    try {
      const getOverviewData = vi.fn(async () => createOverview())
      const { loader, logger } = setup(directory, {
        getOverviewData
      } as Partial<AramHexHttpApiAxiosHelper>)

      const fresh = await loader.loadOverview({})
      expect(fresh.latest.seq).toBe(24)

      getOverviewData.mockRejectedValueOnce(new Error('network unreachable'))
      const cached = await loader.loadOverview({})

      expect(cached.latest.seq).toBe(24)
      expect(cached.heroes['1'].win_rate).toBe(0.6)
      expect(logger.warn).toHaveBeenCalled()
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('keeps the overview and the detail snapshot separately', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'akari-aramhex-'))
    try {
      const getDetailsData = vi.fn(async () => createDetails(25))
      const { loader } = setup(directory, { getDetailsData } as Partial<AramHexHttpApiAxiosHelper>)

      await loader.loadDetails({})

      getDetailsData.mockRejectedValueOnce(new Error('network unreachable'))
      const cached = await loader.loadDetails({})

      expect(cached.latest.seq).toBe(25)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('propagates the failure when no snapshot has been cached yet', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'akari-aramhex-'))
    try {
      const getOverviewData = vi.fn(async () => {
        throw new Error('network unreachable')
      })
      const { loader } = setup(directory, { getOverviewData } as Partial<AramHexHttpApiAxiosHelper>)

      await expect(loader.loadOverview({})).rejects.toThrow('network unreachable')
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
})
