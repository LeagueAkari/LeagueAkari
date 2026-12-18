import type {
  AramHexDetailsData,
  AramHexOverviewData
} from '@shared/data-adapter/champion-data/aramhex'
import type { AramHexHttpApiAxiosHelper } from '@shared/http-api-axios-helper/aramhex'
import { formatError } from '@shared/utils/errors'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { AkariLogger } from '../logger-factory'

const CACHE_KEEP_SNAPSHOTS = 2

interface AramHexCacheKindMap {
  overview: AramHexOverviewData
  details: AramHexDetailsData
}

interface AramHexCacheEntry<K extends keyof AramHexCacheKindMap> {
  seq: number
  savedAt: string
  data: AramHexCacheKindMap[K]
}

/**
 * 海克斯大乱斗数据源的数据体积较大, 且托管在 GitHub 上, 在网络不稳定时容易超时
 *
 * 这里在内存缓存之外额外保留一份磁盘快照, 网络请求失败时回退到最近一次成功下载的数据
 */
export class ChampionDataAramHexLoader {
  constructor(
    private readonly _logger: AkariLogger,
    private readonly _api: AramHexHttpApiAxiosHelper,
    private readonly _cacheDirectory: string
  ) {}

  async loadOverview(options: { signal?: AbortSignal }): Promise<AramHexOverviewData> {
    return this._load('overview', () => this._api.getOverviewData(options))
  }

  async loadDetails(options: { signal?: AbortSignal }): Promise<AramHexDetailsData> {
    return this._load('details', () => this._api.getDetailsData(options))
  }

  private async _load<K extends keyof AramHexCacheKindMap>(
    kind: K,
    load: () => Promise<AramHexCacheKindMap[K]>
  ): Promise<AramHexCacheKindMap[K]> {
    try {
      const data = await load()
      await this._writeCache(kind, data)
      return data
    } catch (error) {
      const cached = await this._readCache(kind)
      if (!cached) throw error

      this._logger.warn(
        `AramHex ${kind} request failed, using cached snapshot seq=${cached.seq}`,
        formatError(error)
      )
      return cached.data
    }
  }

  private async _writeCache<K extends keyof AramHexCacheKindMap>(
    kind: K,
    data: AramHexCacheKindMap[K]
  ) {
    const seq = data.latest.seq
    const entry: AramHexCacheEntry<K> = {
      seq,
      savedAt: new Date().toISOString(),
      data
    }

    try {
      await mkdir(this._cacheDirectory, { recursive: true })
      const target = this._cacheFilePath(kind, seq)
      const temporary = `${target}.tmp`
      await writeFile(temporary, JSON.stringify(entry), 'utf-8')
      await rename(temporary, target)
      await this._pruneCache(kind)
    } catch (error) {
      this._logger.warn('Failed to persist AramHex cache', formatError(error))
    }
  }

  private async _readCache<K extends keyof AramHexCacheKindMap>(
    kind: K
  ): Promise<AramHexCacheEntry<K> | null> {
    try {
      const files = await readdir(this._cacheDirectory)
      const candidates = files
        .map((file) => this._parseCacheFileName(kind, file))
        .filter((seq): seq is number => seq !== null)
        .sort((a, b) => b - a)

      for (const seq of candidates) {
        try {
          const content = await readFile(this._cacheFilePath(kind, seq), 'utf-8')
          const entry = JSON.parse(content) as AramHexCacheEntry<K>
          if (entry?.data?.latest?.seq === seq) return entry
        } catch {
          continue
        }
      }

      return null
    } catch (error) {
      this._logger.warn('Failed to read AramHex cache', formatError(error))
      return null
    }
  }

  private async _pruneCache(kind: keyof AramHexCacheKindMap) {
    const files = await readdir(this._cacheDirectory)
    const seqs = files
      .map((file) => this._parseCacheFileName(kind, file))
      .filter((seq): seq is number => seq !== null)
      .sort((a, b) => b - a)

    await Promise.all(
      seqs
        .slice(CACHE_KEEP_SNAPSHOTS)
        .map((seq) => rm(this._cacheFilePath(kind, seq), { force: true }))
    )
  }

  private _cacheFilePath(kind: keyof AramHexCacheKindMap, seq: number) {
    return join(this._cacheDirectory, `${kind}-${seq}.json`)
  }

  private _parseCacheFileName(kind: keyof AramHexCacheKindMap, file: string) {
    const matched = new RegExp(`^${kind}-(\\d+)\\.json$`).exec(file)
    return matched ? Number(matched[1]) : null
  }
}
