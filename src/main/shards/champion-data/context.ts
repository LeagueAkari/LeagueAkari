import type {
  ChampionDataDetails,
  ChampionDataLoadResult,
  ChampionDataOverview,
  ChampionDataQuery,
  ChampionDataSourceId
} from '@shared/data-adapter/champion-data'

import type { AkariLogger } from '../logger-factory'
import type { MobxUtilsMain } from '../mobx-utils'
import type { SetterSettingService } from '../setting-factory/setter-setting-service'
import type { ChampionDataSettings, ChampionDataState } from './state'

export const CHAMPION_DATA_MAIN_NAMESPACE = 'champion-data-main'
export const CHAMPION_DATA_OPGG_FEATURE_GATE = 'champion-data.source.opgg'
export const CHAMPION_DATA_QQ101_FEATURE_GATE = 'champion-data.source.qq101'
export const CHAMPION_DATA_ARAMHEX_FEATURE_GATE = 'champion-data.source.aramhex'

export function resolveChampionDataSourceGateAvailability(options: {
  opggConfigured: boolean
  qq101Configured: boolean
  aramhexConfigured: boolean
  opggEnabled: boolean
  qq101Enabled: boolean
  aramhexEnabled: boolean
}) {
  if (!options.opggConfigured && !options.qq101Configured && !options.aramhexConfigured) {
    return { opgg: true, qq101: true, aramhex: true }
  }
  return {
    opgg: options.opggEnabled,
    qq101: options.qq101Enabled,
    aramhex: options.aramhexEnabled
  }
}

export interface ChampionDataSourceLoader {
  loadPatches(
    source: ChampionDataSourceId,
    query: ChampionDataQuery,
    options?: ChampionDataLoadOptions
  ): Promise<string[]>
  loadOverview(
    source: ChampionDataSourceId,
    query: ChampionDataQuery,
    options?: ChampionDataLoadOptions
  ): Promise<ChampionDataOverview>
  loadDetails(
    source: ChampionDataSourceId,
    query: ChampionDataQuery,
    championId: number,
    options?: ChampionDataLoadOptions
  ): Promise<ChampionDataDetails | null>
}

export interface ChampionDataLoadOptions {
  signal?: AbortSignal
}

export interface ChampionDataService {
  loadPatches(
    query: ChampionDataQuery,
    options?: ChampionDataLoadOptions
  ): Promise<ChampionDataLoadResult<string[]>>
  loadOverview(
    query: ChampionDataQuery,
    options?: ChampionDataLoadOptions
  ): Promise<ChampionDataLoadResult<ChampionDataOverview>>
  loadDetails(
    query: ChampionDataQuery,
    championId: number,
    options?: ChampionDataLoadOptions
  ): Promise<ChampionDataLoadResult<ChampionDataDetails>>
}

export interface ChampionDataMainContext {
  namespace: string
  logger: AkariLogger
  mobxUtils: MobxUtilsMain
  settings: ChampionDataSettings
  state: ChampionDataState
  settingService: SetterSettingService<ChampionDataSettings>
}
