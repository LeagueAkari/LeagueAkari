import type { AkariIpcRenderer } from '@renderer-shared/shards/ipc'
import type { LoggerRenderer } from '@renderer-shared/shards/logger'
import type { PiniaMobxUtilsRenderer } from '@renderer-shared/shards/pinia-mobx-utils'
import type { ChampionRunesConfig } from '@shared/shards/auto-champ-config'
import type { ChampionDataSourceId } from '@shared/types/champion-data'

export {
  CHAMPION_DATA_MAIN_NAMESPACE,
  CHAMPION_DATA_OPGG_NAMESPACE,
  CHAMPION_DATA_QQ101_NAMESPACE
} from '@shared/shards/champion-data'
export const CHAMPION_DATA_RENDERER_NAMESPACE = 'champion-data-renderer'

export interface ChampionDataRendererContext {
  logger: LoggerRenderer
  ipc: AkariIpcRenderer
  piniaMobxUtils: PiniaMobxUtilsRenderer
}

export interface RuneTask {
  cycle: number
  source: ChampionDataSourceId
  queryKey: string
  runes: ChampionRunesConfig
}

export type RuneAutomationState =
  | { status: 'inactive'; reason: 'no-target' | 'disabled' | 'in-game' }
  | {
      status: 'waiting'
      reason: 'champion' | 'lock' | 'presets' | 'recommendation' | 'refresh' | 'disconnected'
    }
  | {
      status: 'skipped'
      reason:
        | 'manual'
        | 'preset'
        | 'source-unavailable'
        | 'unsupported-mode'
        | 'missing-position'
        | 'empty'
    }
  | { status: 'applying' }
  | { status: 'applied' }
  | { status: 'error'; reason: 'load' | 'apply'; message?: string }
