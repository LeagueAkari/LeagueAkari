import type {
  AramHexDetailsData,
  AramHexLatest,
  AramHexOverviewData
} from '@shared/data-adapter/champion-data/aramhex'
import type { AxiosInstance } from 'axios'

export interface AramHexRequestOptions {
  signal?: AbortSignal
}

const LATEST_CACHE_TTL = 5 * 60 * 1000

export class AramHexHttpApiAxiosHelper {
  static BASE_URL = 'https://raw.githubusercontent.com/czgreat/aramhex-data/main'

  /**
   * GitHub 的 raw 域名在部分网络下会随机出现「TCP 连接成功但 TLS 握手被重置」的情况,
   * 这里同时向 jsDelivr 镜像发起请求, 谁先返回就用谁
   */
  static MIRROR_BASE_URL = 'https://cdn.jsdelivr.net/gh/czgreat/aramhex-data@main'

  private _latestCache: { data: AramHexLatest; fetchedAt: number } | null = null
  private _overviewCache: { seq: number; data: AramHexOverviewData } | null = null
  private _overviewPending: { seq: number; promise: Promise<AramHexOverviewData> } | null = null
  private _detailsCache: { seq: number; data: AramHexDetailsData } | null = null
  private _detailsPending: { seq: number; promise: Promise<AramHexDetailsData> } | null = null

  constructor(private readonly _http: AxiosInstance) {
    if (!_http.defaults.baseURL) _http.defaults.baseURL = AramHexHttpApiAxiosHelper.BASE_URL
  }

  async getLatest(options: AramHexRequestOptions = {}) {
    if (this._latestCache && Date.now() - this._latestCache.fetchedAt < LATEST_CACHE_TTL) {
      return this._latestCache.data
    }

    const data = await this._getJson<AramHexLatest>('latest.json', options)
    this._latestCache = { data, fetchedAt: Date.now() }
    return data
  }

  async getOverviewData(options: AramHexRequestOptions = {}): Promise<AramHexOverviewData> {
    const latest = await this.getLatest(options)
    if (this._overviewCache?.seq === latest.seq) return this._overviewCache.data
    if (this._overviewPending?.seq === latest.seq) return this._overviewPending.promise

    const promise = this._fetchOverviewData(latest, options)
    this._overviewPending = { seq: latest.seq, promise }

    try {
      const data = await promise
      this._overviewCache = { seq: latest.seq, data }
      return data
    } finally {
      if (this._overviewPending?.seq === latest.seq) this._overviewPending = null
    }
  }

  async getDetailsData(options: AramHexRequestOptions = {}): Promise<AramHexDetailsData> {
    const latest = await this.getLatest(options)
    if (this._detailsCache?.seq === latest.seq) return this._detailsCache.data
    if (this._detailsPending?.seq === latest.seq) return this._detailsPending.promise

    const promise = this._fetchDetailsData(latest, options)
    this._detailsPending = { seq: latest.seq, promise }

    try {
      const data = await promise
      this._detailsCache = { seq: latest.seq, data }
      return data
    } finally {
      if (this._detailsPending?.seq === latest.seq) this._detailsPending = null
    }
  }

  private async _fetchOverviewData(
    latest: AramHexLatest,
    options: AramHexRequestOptions
  ): Promise<AramHexOverviewData> {
    const heroes = await this._getJson<AramHexOverviewData['heroes']>(
      `${latest.path}/heroes.json`,
      options
    )

    return { latest, heroes }
  }

  private async _fetchDetailsData(
    latest: AramHexLatest,
    options: AramHexRequestOptions
  ): Promise<AramHexDetailsData> {
    const base = latest.path
    const [heroes, heroAugments, heroSpells, heroItems, coreBuilds, meta] = await Promise.all([
      this._getJson<AramHexDetailsData['heroes']>(`${base}/heroes.json`, options),
      this._getJson<AramHexDetailsData['heroAugments']>(`${base}/hero_augments.json`, options),
      this._getJson<AramHexDetailsData['heroSpells']>(`${base}/hero_spells.json`, options),
      this._getJson<AramHexDetailsData['heroItems']>(`${base}/hero_items.json`, options),
      this._getOptionalJson<AramHexDetailsData['coreBuilds']>(
        `${base}/core_builds.json`,
        options,
        {}
      ),
      this._getOptionalJson<AramHexDetailsData['meta']>(`${base}/meta.json`, options, {})
    ])

    return {
      latest,
      heroes,
      heroAugments,
      heroSpells,
      heroItems,
      coreBuilds,
      meta
    }
  }

  private async _getJson<T>(path: string, options: AramHexRequestOptions): Promise<T> {
    const controller = new AbortController()
    const abort = () => controller.abort()
    options.signal?.addEventListener('abort', abort, { once: true })

    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    const request = (baseUrl: string) =>
      this._http
        .get<T>(`${baseUrl}${normalizedPath}`, { signal: controller.signal })
        .then((response) => response.data)

    try {
      return await Promise.any([
        request(AramHexHttpApiAxiosHelper.BASE_URL),
        request(AramHexHttpApiAxiosHelper.MIRROR_BASE_URL)
      ]).finally(() => controller.abort())
    } catch (error) {
      if (options.signal?.aborted) {
        throw options.signal.reason ?? new Error('AramHex request aborted')
      }

      if (error instanceof AggregateError) {
        throw error.errors[0] ?? new Error('AramHex request failed')
      }

      throw error
    } finally {
      options.signal?.removeEventListener('abort', abort)
    }
  }

  private async _getOptionalJson<T>(
    path: string,
    options: AramHexRequestOptions,
    fallback: T
  ): Promise<T> {
    try {
      return await this._getJson<T>(path, options)
    } catch {
      return fallback
    }
  }
}
