import { describe, expect, it, vi } from 'vitest'

import { createFriendLastGameLoader, isAbortLikeError, isRateLimitError } from './last-game-loader'

describe('last-game-loader', () => {
  it('detects HTTP 429 and rate-limit error shapes', () => {
    expect(isRateLimitError({ response: { status: 429 } })).toBe(true)
    expect(isRateLimitError({ status: 429 })).toBe(true)
    expect(isRateLimitError({ code: 'ERR_TOO_MANY_REQUESTS' })).toBe(true)
    expect(isRateLimitError(new Error('Request failed with status code 429'))).toBe(true)
    expect(isRateLimitError(new Error('Rate limit exceeded'))).toBe(true)
    expect(isRateLimitError({ response: { status: 500 } })).toBe(false)
    expect(isRateLimitError(null)).toBe(false)

    expect(isAbortLikeError({ name: 'AbortError' })).toBe(true)
    expect(isAbortLikeError({ code: 'ERR_CANCELED' })).toBe(true)
    expect(isAbortLikeError(new Error('boom'))).toBe(false)
  })

  it('skips already-loaded and duplicate puuids and paces requests sequentially', async () => {
    const fetchLastGameDate = vi.fn(async (puuid: string) =>
      puuid === 'p1' ? 1700000000000 : null
    )
    const sleep = vi.fn(async (_ms: number, _signal: AbortSignal) => {})
    const results = new Map<string, number | null>()
    const progress: Array<[number, number]> = []

    const loader = createFriendLastGameLoader({
      fetchLastGameDate,
      delayMs: 250,
      sleep
    })

    const outcome = await loader.loadBatch(['p1', 'p2', 'p1', 'p3'], {
      isAlreadyLoaded: (puuid) => puuid === 'p2',
      onItemResult: (puuid, date) => results.set(puuid, date),
      onProgress: (completed, total) => progress.push([completed, total])
    })

    expect(outcome).toEqual({ status: 'completed', completed: 2, total: 2 })
    expect(fetchLastGameDate).toHaveBeenCalledTimes(2)
    expect(fetchLastGameDate.mock.calls.map((c) => c[0])).toEqual(['p1', 'p3'])
    expect(sleep).toHaveBeenCalledTimes(1)
    expect(sleep.mock.calls[0][0]).toBe(250)
    expect(results.get('p1')).toBe(1700000000000)
    expect(results.get('p3')).toBeNull()
    expect(progress).toEqual([
      [0, 2],
      [1, 2],
      [2, 2]
    ])
  })

  it('stops the entire batch immediately when encountering HTTP 429', async () => {
    const fetchLastGameDate = vi.fn(async (puuid: string) => {
      if (puuid === 'p2') {
        throw { response: { status: 429 }, message: 'Too Many Requests' }
      }

      return 123
    })
    const sleep = vi.fn(async (_ms: number, _signal: AbortSignal) => {})
    const results: string[] = []

    const loader = createFriendLastGameLoader({
      fetchLastGameDate,
      delayMs: 100,
      sleep
    })

    const outcome = await loader.loadBatch(['p1', 'p2', 'p3', 'p4'], {
      onItemResult: (puuid) => results.push(puuid)
    })

    expect(outcome).toEqual({ status: 'rate-limited', completed: 1, total: 4 })
    expect(fetchLastGameDate.mock.calls.map((c) => c[0])).toEqual(['p1', 'p2'])
    expect(results).toEqual(['p1'])
  })

  it('cancels an active batch when cancelAll or a new batch is started', async () => {
    let releaseFirst!: () => void
    const firstPending = new Promise<void>((resolve) => {
      releaseFirst = resolve
    })

    const fetchLastGameDate = vi.fn(async (puuid: string, signal: AbortSignal) => {
      if (puuid === 'p1') {
        await firstPending

        if (signal.aborted) {
          throw { name: 'AbortError' }
        }
      }

      return 456
    })

    const loader = createFriendLastGameLoader({
      fetchLastGameDate,
      delayMs: 0
    })

    const firstRun = loader.loadBatch(['p1', 'p2'])
    const secondRun = loader.loadBatch(['p3'])

    releaseFirst()

    const [firstResult, secondResult] = await Promise.all([firstRun, secondRun])

    expect(firstResult.status).toBe('aborted')
    expect(secondResult).toEqual({ status: 'completed', completed: 1, total: 1 })
    expect(fetchLastGameDate.mock.calls.map((c) => c[0])).toEqual(['p1', 'p3'])
  })

  it('skips targets that become loaded mid-batch without re-fetching or sleeping', async () => {
    const loaded = new Set<string>()
    const fetchLastGameDate = vi.fn(async (puuid: string) => {
      loaded.add(puuid)
      if (puuid === 'p1') {
        loaded.add('p2')
      }

      return 100
    })
    const sleep = vi.fn(async (_ms: number, _signal: AbortSignal) => {})

    const loader = createFriendLastGameLoader({
      fetchLastGameDate,
      delayMs: 250,
      sleep
    })

    const outcome = await loader.loadBatch(['p1', 'p2', 'p3'], {
      isAlreadyLoaded: (puuid) => loaded.has(puuid)
    })

    expect(outcome).toEqual({ status: 'completed', completed: 3, total: 3 })
    expect(fetchLastGameDate.mock.calls.map((c) => c[0])).toEqual(['p1', 'p3'])
    expect(sleep).toHaveBeenCalledTimes(1)
  })

  it('handles single-friend loading and surfaces rate-limit status', async () => {
    const fetchLastGameDate = vi
      .fn()
      .mockResolvedValueOnce(999)
      .mockRejectedValueOnce({ status: 429 })

    const loader = createFriendLastGameLoader({ fetchLastGameDate })

    expect(await loader.loadSingle('p1')).toEqual({ status: 'loaded', lastGameDate: 999 })
    expect(await loader.loadSingle('p2')).toEqual({ status: 'rate-limited' })
  })
})
