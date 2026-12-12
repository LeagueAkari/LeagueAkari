import {
  CHAMPION_DATA_OPGG_FEATURE_GATE,
  CHAMPION_DATA_QQ101_FEATURE_GATE
} from '@shared/types/champion-data'

import type { FeatureGatingMain } from '../feature-gating'
import type { AkariLogger } from '../logger-factory'
import type { SetterSettingService } from '../setting-factory/setter-setting-service'
import type { ChampionDataSettings } from './state'

export {
  CHAMPION_DATA_MAIN_NAMESPACE,
  CHAMPION_DATA_OPGG_NAMESPACE,
  CHAMPION_DATA_QQ101_NAMESPACE
} from '@shared/shards/champion-data'
export { CHAMPION_DATA_OPGG_FEATURE_GATE, CHAMPION_DATA_QQ101_FEATURE_GATE }

export interface ChampionDataMainContext {
  namespace: string
  featureGating: FeatureGatingMain
  logger: AkariLogger
  settingService: SetterSettingService<ChampionDataSettings>
}
