import { IAkariShardInitDispose, Shard } from '@shared/akari-shard'
import type { ChampionDataPreferences } from '@shared/data-adapter/champion-data'
import { AramHexHttpApiAxiosHelper } from '@shared/http-api-axios-helper/aramhex'
import { OpggHttpApiAxiosHelper } from '@shared/http-api-axios-helper/opgg'
import { Qq101HttpApiAxiosHelper } from '@shared/http-api-axios-helper/qq101'
import axios, { type AxiosInstance } from 'axios'
import type { AxiosRetry } from 'axios-retry'
import { app } from 'electron'
import { Agent as HttpsAgent } from 'node:https'
import { join } from 'node:path'
import { z } from 'zod'

import { FeatureGatingMain } from '../feature-gating'
import { AkariIpcMain } from '../ipc'
import { type AkariLogger, LoggerFactoryMain } from '../logger-factory'
import { MobxUtilsMain } from '../mobx-utils'
import { NetworkMain } from '../network'
import { SettingFactoryMain } from '../setting-factory'
import type { SetterSettingService } from '../setting-factory/setter-setting-service'
import { ChampionDataAramHexLoader } from './aramhex-loader'
import {
  CHAMPION_DATA_ARAMHEX_FEATURE_GATE,
  CHAMPION_DATA_MAIN_NAMESPACE,
  CHAMPION_DATA_OPGG_FEATURE_GATE,
  CHAMPION_DATA_QQ101_FEATURE_GATE,
  type ChampionDataMainContext,
  resolveChampionDataSourceGateAvailability
} from './context'
import { ChampionDataIpcHandlers } from './ipc-handlers'
import { ChampionDataServiceController } from './service-controller'
import { ChampionDataMainSourceLoader } from './source-loader'
import { ChampionDataSettings, ChampionDataState } from './state'

const axiosRetry = require('axios-retry').default as AxiosRetry

const ARAMHEX_CACHE_DIRECTORY_NAME = 'aramhex-cache'

const preferencesSchema: z.ZodType<ChampionDataPreferences> = z.object({
  mode: z.enum(['ranked', 'classic', 'aram', 'aram_mayhem', 'arena', 'nexus_blitz', 'urf']),
  position: z.enum(['all', 'top', 'jungle', 'middle', 'bottom', 'utility', 'none']),
  region: z.string().min(1),
  tier: z.union([z.string(), z.number()])
})

@Shard(ChampionDataMain.id)
export class ChampionDataMain implements IAkariShardInitDispose {
  static id = CHAMPION_DATA_MAIN_NAMESPACE

  public readonly settings = new ChampionDataSettings()
  public readonly state = new ChampionDataState()

  private readonly _logger: AkariLogger
  private readonly _settingService: SetterSettingService<ChampionDataSettings>
  private readonly _context: ChampionDataMainContext
  private readonly _opggHttpClient: AxiosInstance
  private readonly _qq101HttpClient: AxiosInstance
  private readonly _aramhexHttpClient: AxiosInstance
  private readonly _sourceLoader: ChampionDataMainSourceLoader
  private readonly _service: ChampionDataServiceController
  private readonly _ipcHandlers: ChampionDataIpcHandlers

  constructor(
    private readonly _network: NetworkMain,
    private readonly _featureGating: FeatureGatingMain,
    private readonly _ipc: AkariIpcMain,
    loggerFactory: LoggerFactoryMain,
    private readonly _mobxUtils: MobxUtilsMain,
    settingFactory: SettingFactoryMain
  ) {
    this._logger = loggerFactory.create(ChampionDataMain.id)
    this._settingService = settingFactory.register(
      ChampionDataMain.id,
      {
        preferredSource: {
          default: this.settings.preferredSource,
          schema: z.enum(['opgg', 'qq101', 'aramhex'])
        },
        preferences: { default: this.settings.preferences, schema: preferencesSchema }
      },
      this.settings
    )
    this._opggHttpClient = this._createHttpClient()
    this._qq101HttpClient = this._createHttpClient({
      Accept: 'application/json, text/plain, */*',
      Referer: 'https://101.qq.com/',
      'User-Agent': 'LeagueAkari'
    })
    this._aramhexHttpClient = this._createAramHexHttpClient()
    const opggApi = new OpggHttpApiAxiosHelper(this._opggHttpClient)
    const qq101Api = new Qq101HttpApiAxiosHelper(this._qq101HttpClient)
    const aramhexLoader = new ChampionDataAramHexLoader(
      this._logger,
      new AramHexHttpApiAxiosHelper(this._aramhexHttpClient),
      join(app.getPath('userData'), ARAMHEX_CACHE_DIRECTORY_NAME)
    )
    this._sourceLoader = new ChampionDataMainSourceLoader(
      this._logger,
      opggApi,
      qq101Api,
      aramhexLoader
    )
    this._context = {
      namespace: ChampionDataMain.id,
      logger: this._logger,
      mobxUtils: this._mobxUtils,
      settings: this.settings,
      state: this.state,
      settingService: this._settingService
    }
    this._service = new ChampionDataServiceController(this._context, this._sourceLoader)
    this._ipcHandlers = new ChampionDataIpcHandlers(this._context, this._ipc, this._service)
  }

  async onInit() {
    await this._settingService.applyToState()
    this._mobxUtils.propSync(ChampionDataMain.id, 'settings', this.settings, [
      'preferredSource',
      'preferences'
    ])
    this._mobxUtils.propSync(ChampionDataMain.id, 'state', this.state, [
      'availability',
      'lastEffectiveSource',
      'lastFallbackReason'
    ])
    this._watchAvailability()
    this._watchNetworkProxy()
    this._ipcHandlers.register()
  }

  async onDispose() {
    this._ipcHandlers.dispose()
  }

  loadOverview(query: Parameters<ChampionDataServiceController['loadOverview']>[0]) {
    return this._service.loadOverview(query)
  }

  loadPatches(query: Parameters<ChampionDataServiceController['loadPatches']>[0]) {
    return this._service.loadPatches(query)
  }

  loadDetails(
    query: Parameters<ChampionDataServiceController['loadDetails']>[0],
    championId: number
  ) {
    return this._service.loadDetails(query, championId)
  }

  private _createHttpClient(headers?: Record<string, string>, timeout = 8_000, retries = 1) {
    const client = this._network.createAxiosClient({ timeout, headers })
    axiosRetry(client, {
      retries,
      shouldResetTimeout: true,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) =>
        axiosRetry.isNetworkOrIdempotentRequestError(error) ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT'
    })
    return client
  }

  /**
   * AramHex 的数据托管在 GitHub 上, Chromium 的 session.fetch 在 IPv6 不可用时
   * 会一直等待 TCP 连接超时, 这里改用 Node 的 HTTP 栈
   */
  private _createAramHexHttpClient() {
    const agent = new HttpsAgent({
      keepAlive: false,
      maxSockets: 12,
      maxFreeSockets: 0
    })

    const client = axios.create({
      timeout: 20_000,
      httpsAgent: agent,
      headers: { Accept: 'application/json, text/plain, */*', 'User-Agent': 'LeagueAkari' }
    })
    axiosRetry(client, {
      retries: 2,
      shouldResetTimeout: true,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) =>
        axiosRetry.isNetworkOrIdempotentRequestError(error) ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT'
    })
    return client
  }

  private _applyAramHexProxy() {
    const setting = this._network.settings.httpProxy
    this._aramhexHttpClient.defaults.proxy =
      setting.strategy === 'fixed-servers' ? { host: setting.host, port: setting.port } : false
  }

  private _watchAvailability() {
    this._mobxUtils.reaction(
      () => {
        const opggConfigured = this._featureGating.hasConfiguredGate(
          CHAMPION_DATA_OPGG_FEATURE_GATE
        )
        const qq101Configured = this._featureGating.hasConfiguredGate(
          CHAMPION_DATA_QQ101_FEATURE_GATE
        )
        const aramhexConfigured = this._featureGating.hasConfiguredGate(
          CHAMPION_DATA_ARAMHEX_FEATURE_GATE
        )
        const sourceGates = resolveChampionDataSourceGateAvailability({
          opggConfigured,
          qq101Configured,
          aramhexConfigured,
          opggEnabled: this._featureGating.isEnabled(CHAMPION_DATA_OPGG_FEATURE_GATE, false),
          qq101Enabled: this._featureGating.isEnabled(CHAMPION_DATA_QQ101_FEATURE_GATE, false),
          // 新增数据源尚未发布远端开关时默认启用
          aramhexEnabled: aramhexConfigured
            ? this._featureGating.isEnabled(CHAMPION_DATA_ARAMHEX_FEATURE_GATE, false)
            : true
        })
        return {
          preferredSource: this.settings.preferredSource,
          ...sourceGates
        }
      },
      ({ preferredSource, opgg, qq101, aramhex }) => {
        this.state.setAvailability({
          preferredSource,
          sources: {
            opgg: { enabled: opgg },
            qq101: { enabled: qq101 },
            aramhex: { enabled: aramhex }
          }
        })
      },
      { fireImmediately: true }
    )
  }

  private _watchNetworkProxy() {
    this._mobxUtils.reaction(
      () => this._network.settings.httpProxy,
      () => this._applyAramHexProxy(),
      { fireImmediately: true }
    )
  }
}
