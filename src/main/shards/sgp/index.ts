import { IAkariShardInitDispose, Shard } from '@shared/akari-shard'
import { SgpHttpApiAxiosHelper } from '@shared/http-api-axios-helper/sgp'
import type { AxiosInstance } from 'axios'
import * as rax from 'retry-axios'

import { AkariApiMain } from '../akari-api'
import { AkariProtocolMain } from '../akari-protocol'
import { LeagueClientMain } from '../league-client'
import { AkariLogger, LoggerFactoryMain } from '../logger-factory'
import { MobxUtilsMain } from '../mobx-utils'
import { NetworkMain } from '../network'
import { closeResponseStreamBeforeRetry } from '../network/axios-client'
import { SGP_MAIN_NAMESPACE, type SgpMainContext } from './context'
import { SgpHttpClientController } from './http-client-controller'
import { SgpProtocolController } from './protocol-controller'
import { SgpState } from './state'
import { SgpTokenStateController } from './token-state-controller'

/**
 * Service Gateway Proxy (for **League** of Legends)
 * 处理任何跨区相关逻辑, 提供 API 调用或数据转换
 */
@Shard(SgpMain.id)
export class SgpMain implements IAkariShardInitDispose {
  static id = SGP_MAIN_NAMESPACE

  public readonly state: SgpState

  private readonly _logger: AkariLogger
  private readonly _sgpApi: SgpHttpApiAxiosHelper
  private readonly _httpClient: AxiosInstance
  private readonly _context: SgpMainContext
  private readonly _httpClientController: SgpHttpClientController
  private readonly _protocolController: SgpProtocolController
  private readonly _tokenStateWatcher: SgpTokenStateController

  get api() {
    return this._sgpApi
  }

  constructor(
    private readonly _network: NetworkMain,
    _loggerFactory: LoggerFactoryMain,
    private readonly _protocol: AkariProtocolMain,
    private readonly _mobxUtils: MobxUtilsMain,
    private readonly _leagueClient: LeagueClientMain,
    private readonly _akariApi: AkariApiMain
  ) {
    this._httpClient = this._network.createAxiosClient({
      raxConfig: { onRetryAttempt: closeResponseStreamBeforeRetry }
    })
    rax.attach(this._httpClient)

    this._logger = _loggerFactory.create(SgpMain.id)

    this.state = new SgpState(this._leagueClient, this._akariApi)
    this._sgpApi = new SgpHttpApiAxiosHelper(this._httpClient)
    this._context = {
      namespace: SgpMain.id,
      httpClient: this._httpClient,
      leagueClient: this._leagueClient,
      logger: this._logger,
      mobxUtils: this._mobxUtils,
      protocol: this._protocol,
      state: this.state
    }
    this._httpClientController = new SgpHttpClientController(this._context)
    this._protocolController = new SgpProtocolController(this._context)
    this._tokenStateWatcher = new SgpTokenStateController(this._context)
  }

  async onInit() {
    this._mobxUtils.propSync(SgpMain.id, 'state', this.state, [
      'availability',
      'isTokenReady',
      'leagueServers',
      'supportedQueues',
      'connectionSuccessesCounted',
      'connectionFailuresCounted'
    ])

    this._tokenStateWatcher.watch()
    this._httpClientController.init()
    this._protocolController.register()
  }
}
