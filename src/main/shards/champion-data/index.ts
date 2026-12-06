import { IAkariShardInitDispose, Shard } from '@shared/akari-shard'
import { championDataAutomationSettingsSchema } from '@shared/shards/champion-data/automation'
import {
  championDataSourcePreferencesSchema,
  isChampionDataSourceAllowed
} from '@shared/shards/champion-data/source-preferences'
import type {
  OpggChampionDataPreferences,
  Qq101ChampionDataPreferences
} from '@shared/types/champion-data'
import {
  OPGG_CHAMPION_DATA_MODES,
  OPGG_RANKED_POSITIONS,
  OPGG_REGIONS,
  OPGG_TIER_FILTERS
} from '@shared/types/opgg'
import { z } from 'zod'

import { AkariProtocolMain } from '../akari-protocol'
import { FeatureGatingMain } from '../feature-gating'
import { AkariIpcMain } from '../ipc'
import { type AkariLogger, LoggerFactoryMain } from '../logger-factory'
import { MobxUtilsMain } from '../mobx-utils'
import { NetworkMain } from '../network'
import { SettingFactoryMain } from '../setting-factory'
import type { SetterSettingService } from '../setting-factory/setter-setting-service'
import { WindowManagerMain } from '../window-manager'
import {
  CHAMPION_DATA_MAIN_NAMESPACE,
  CHAMPION_DATA_OPGG_FEATURE_GATE,
  CHAMPION_DATA_OPGG_NAMESPACE,
  CHAMPION_DATA_QQ101_FEATURE_GATE,
  CHAMPION_DATA_QQ101_NAMESPACE,
  type ChampionDataMainContext
} from './context'
import { ChampionDataIpcHandlers } from './ipc-handlers'
import { ChampionDataProtocolController } from './protocol-controller'
import { ChampionDataSettings, ChampionDataState } from './state'

const opggPreferencesSchema: z.ZodType<OpggChampionDataPreferences> = z.object({
  mode: z.enum(OPGG_CHAMPION_DATA_MODES),
  position: z.enum(['all', ...OPGG_RANKED_POSITIONS]),
  region: z.enum(OPGG_REGIONS),
  tier: z.enum(OPGG_TIER_FILTERS)
})

const qq101PreferencesSchema: z.ZodType<Qq101ChampionDataPreferences> = z.object({
  mode: z.enum(['ranked', 'classic', 'aram', 'aram_mayhem']),
  position: z.enum(['all', 'top', 'jungle', 'middle', 'bottom', 'utility']),
  patch: z.string().min(1).nullable(),
  tier: z.number().int()
})

@Shard(ChampionDataMain.id)
export class ChampionDataMain implements IAkariShardInitDispose {
  static id = CHAMPION_DATA_MAIN_NAMESPACE

  public readonly settings = new ChampionDataSettings()
  public readonly state: ChampionDataState

  private readonly _logger: AkariLogger
  private readonly _settingService: SetterSettingService<ChampionDataSettings>
  private readonly _context: ChampionDataMainContext
  private readonly _ipcHandlers: ChampionDataIpcHandlers
  private readonly _protocolController: ChampionDataProtocolController

  constructor(
    private readonly _network: NetworkMain,
    private readonly _protocol: AkariProtocolMain,
    private readonly _featureGating: FeatureGatingMain,
    private readonly _ipc: AkariIpcMain,
    loggerFactory: LoggerFactoryMain,
    private readonly _mobxUtils: MobxUtilsMain,
    settingFactory: SettingFactoryMain,
    windowManager: WindowManagerMain
  ) {
    this.state = new ChampionDataState(this.settings, windowManager.secondaryWindow)

    this._logger = loggerFactory.create(ChampionDataMain.id)
    this._settingService = settingFactory.register(
      ChampionDataMain.id,
      {
        automation: {
          default: this.settings.automation,
          schema: championDataAutomationSettingsSchema
        },
        sourcePreferences: {
          default: this.settings.sourcePreferences,
          schema: championDataSourcePreferencesSchema
        },
        flashPosition: {
          default: this.settings.flashPosition,
          schema: z.enum(['auto', 'd', 'f'])
        },
        opggPreferences: {
          default: this.settings.opggPreferences,
          schema: opggPreferencesSchema
        },
        qq101Preferences: {
          default: this.settings.qq101Preferences,
          schema: qq101PreferencesSchema
        }
      },
      this.settings
    )

    this._context = {
      namespace: ChampionDataMain.id,
      featureGating: this._featureGating,
      logger: this._logger,
      settingService: this._settingService
    }

    this._protocolController = new ChampionDataProtocolController(
      this._context,
      this._protocol,
      this._network
    )
    this._ipcHandlers = new ChampionDataIpcHandlers(this._context, this._ipc)
  }

  async onInit() {
    await this._settingService.applyToState()
    this._watchFeatureGates()

    this._mobxUtils.propSync(ChampionDataMain.id, 'settings', this.settings, [
      'automation',
      'sourcePreferences',
      'flashPosition',
      'opggPreferences',
      'qq101Preferences'
    ])
    this._mobxUtils.propSync(CHAMPION_DATA_OPGG_NAMESPACE, 'state', this.state.opgg, 'enabled')
    this._mobxUtils.propSync(CHAMPION_DATA_QQ101_NAMESPACE, 'state', this.state.qq101, 'enabled')
    this._mobxUtils.propSync(
      ChampionDataMain.id,
      'automationStatus',
      this.state,
      'canAutoApplyRunes'
    )

    this._ipcHandlers.register()
    this._protocolController.register()
  }

  async onDispose() {
    this._protocolController.unregister()
  }

  private _watchFeatureGates() {
    this._mobxUtils.reaction(
      () => this._featureGating.getEvaluation(CHAMPION_DATA_OPGG_FEATURE_GATE, true),
      (evaluation) => {
        this.state.opgg.enabled = isChampionDataSourceAllowed(evaluation)
      },
      { fireImmediately: true }
    )

    this._mobxUtils.reaction(
      () => this._featureGating.getEvaluation(CHAMPION_DATA_QQ101_FEATURE_GATE, true),
      (evaluation) => {
        this.state.qq101.enabled = isChampionDataSourceAllowed(evaluation)
      },
      { fireImmediately: true }
    )
  }
}
