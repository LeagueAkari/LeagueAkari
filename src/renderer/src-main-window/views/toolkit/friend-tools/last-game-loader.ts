/**
 * Spacing between sequential friend match-history requests to avoid triggering
 * LCU/SGP burst rate limits (HTTP 429) on large friend lists.
 */
export const DEFAULT_FRIEND_LAST_GAME_DELAY_MS = 350

export type FriendLastGameBatchResult = {
  status: 'completed' | 'aborted' | 'rate-limited'
  completed: number
  total: number
}

export type FriendLastGameSingleResult =
  | { status: 'loaded'; lastGameDate: number | null }
  | { status: 'rate-limited' }
  | { status: 'aborted' }
  | { status: 'failed' }

export type FriendLastGameLoaderOptions = {
  fetchLastGameDate: (puuid: string, signal: AbortSignal) => Promise<number | null>
  delayMs?: number
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>
}

export type FriendLastGameBatchCallbacks = {
  isAlreadyLoaded?: (puuid: string) => boolean
  onItemStart?: (puuid: string) => void
  onItemResult?: (puuid: string, lastGameDate: number | null) => void
  onItemEnd?: (puuid: string) => void
  onProgress?: (completed: number, total: number) => void
}

export function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }

  const candidate = error as {
    status?: unknown
    code?: unknown
    message?: unknown
    response?: { status?: unknown }
  }

  if (candidate.status === 429 || candidate.response?.status === 429) {
    return true
  }

  if (candidate.code === 'ERR_TOO_MANY_REQUESTS') {
    return true
  }

  if (typeof candidate.message === 'string') {
    return /\b429\b|rate[\s-]*limit|too many requests/i.test(candidate.message)
  }

  return false
}

export function isAbortLikeError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }

  const candidate = error as { name?: unknown; code?: unknown }

  return (
    candidate.name === 'AbortError' ||
    candidate.name === 'CanceledError' ||
    candidate.code === 'ERR_CANCELED'
  )
}

export function abortableSleep(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.resolve()
  }

  if (ms <= 0) {
    return Promise.resolve()
  }

  return new Promise<void>((resolve) => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)

    signal.addEventListener('abort', onAbort, { once: true })
  })
}

export function createFriendLastGameLoader(options: FriendLastGameLoaderOptions) {
  const {
    fetchLastGameDate,
    delayMs = DEFAULT_FRIEND_LAST_GAME_DELAY_MS,
    sleep = abortableSleep
  } = options

  let batchController: AbortController | null = null
  const singleControllers = new Map<string, AbortController>()

  const cancelBatch = () => {
    if (batchController) {
      batchController.abort()
      batchController = null
    }
  }

  const cancelAll = () => {
    cancelBatch()

    for (const controller of singleControllers.values()) {
      controller.abort()
    }

    singleControllers.clear()
  }

  const loadSingle = async (puuid: string): Promise<FriendLastGameSingleResult> => {
    const previous = singleControllers.get(puuid)

    if (previous) {
      previous.abort()
    }

    const controller = new AbortController()
    singleControllers.set(puuid, controller)

    try {
      const lastGameDate = await fetchLastGameDate(puuid, controller.signal)

      if (controller.signal.aborted) {
        return { status: 'aborted' }
      }

      return { status: 'loaded', lastGameDate }
    } catch (error) {
      if (controller.signal.aborted || isAbortLikeError(error)) {
        return { status: 'aborted' }
      }

      if (isRateLimitError(error)) {
        return { status: 'rate-limited' }
      }

      return { status: 'failed' }
    } finally {
      if (singleControllers.get(puuid) === controller) {
        singleControllers.delete(puuid)
      }
    }
  }

  const loadBatch = async (
    puuids: string[],
    callbacks: FriendLastGameBatchCallbacks = {}
  ): Promise<FriendLastGameBatchResult> => {
    cancelBatch()

    const uniqueTargets: string[] = []
    const seen = new Set<string>()

    for (const puuid of puuids) {
      if (!puuid || seen.has(puuid) || callbacks.isAlreadyLoaded?.(puuid)) {
        continue
      }

      seen.add(puuid)
      uniqueTargets.push(puuid)
    }

    const total = uniqueTargets.length

    if (total === 0) {
      callbacks.onProgress?.(0, 0)
      return { status: 'completed', completed: 0, total: 0 }
    }

    const controller = new AbortController()
    batchController = controller

    let completed = 0
    callbacks.onProgress?.(0, total)

    try {
      for (let index = 0; index < total; index++) {
        if (controller.signal.aborted) {
          return { status: 'aborted', completed, total }
        }

        const puuid = uniqueTargets[index]

        if (callbacks.isAlreadyLoaded?.(puuid)) {
          completed += 1
          callbacks.onProgress?.(completed, total)
          continue
        }

        callbacks.onItemStart?.(puuid)

        try {
          const lastGameDate = await fetchLastGameDate(puuid, controller.signal)

          if (controller.signal.aborted) {
            return { status: 'aborted', completed, total }
          }

          callbacks.onItemResult?.(puuid, lastGameDate)
        } catch (error) {
          if (controller.signal.aborted || isAbortLikeError(error)) {
            return { status: 'aborted', completed, total }
          }

          if (isRateLimitError(error)) {
            return { status: 'rate-limited', completed, total }
          }
        } finally {
          callbacks.onItemEnd?.(puuid)
        }

        completed += 1
        callbacks.onProgress?.(completed, total)

        if (index < total - 1 && delayMs > 0) {
          await sleep(delayMs, controller.signal)

          if (controller.signal.aborted) {
            return { status: 'aborted', completed, total }
          }
        }
      }

      return { status: 'completed', completed, total }
    } finally {
      if (batchController === controller) {
        batchController = null
      }
    }
  }

  return {
    loadSingle,
    loadBatch,
    cancelBatch,
    cancelAll
  }
}
