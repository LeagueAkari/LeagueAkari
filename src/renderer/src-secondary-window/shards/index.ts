import { createManager } from '@renderer-shared/shards'
import { AkariApiRenderer } from '@renderer-shared/shards/akari-api'
import { AkariNavigationRenderer } from '@renderer-shared/shards/akari-navigation'
import { AkariProtocolRenderer } from '@renderer-shared/shards/akari-protocol'
import { AppCommonRenderer } from '@renderer-shared/shards/app-common'
import { AutoChampConfigRenderer } from '@renderer-shared/shards/auto-champ-config'
import { AutoGameflowRenderer } from '@renderer-shared/shards/auto-gameflow'
import { AutoSelectRenderer } from '@renderer-shared/shards/auto-select'
import { ChampionDataAutomationRenderer } from '@renderer-shared/shards/champion-data-automation'
import { ExtraAssetsRenderer } from '@renderer-shared/shards/extra-assets'
import { FeatureGatingRenderer } from '@renderer-shared/shards/feature-gating'
import { AkariIpcRenderer } from '@renderer-shared/shards/ipc'
import {
  LeagueClientRenderer,
  LeagueClientRendererConfig
} from '@renderer-shared/shards/league-client'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { PiniaMobxUtilsRenderer } from '@renderer-shared/shards/pinia-mobx-utils'
import { SettingUtilsRenderer } from '@renderer-shared/shards/setting-utils'
import { SetupInAppScopeRenderer } from '@renderer-shared/shards/setup-in-app-scope'
import { WindowManagerRenderer } from '@renderer-shared/shards/window-manager'
import { ChampionDataRenderer } from '@secondary-window/shards/champion-data'

const manager = createManager()

manager.use(AkariIpcRenderer)
manager.use(AkariApiRenderer)
manager.use(AkariNavigationRenderer)
manager.use(AkariProtocolRenderer)
manager.use(AppCommonRenderer)
manager.use(AutoChampConfigRenderer)
manager.use(AutoGameflowRenderer)
manager.use(AutoSelectRenderer)
manager.use(ChampionDataAutomationRenderer)
manager.use(ExtraAssetsRenderer, { subscribeAramBalance: true })
manager.use(ChampionDataRenderer)
manager.use(FeatureGatingRenderer)
manager.use(LeagueClientRenderer, {
  subscribeState: {
    gameData: true,
    gameflow: true,
    summoner: true,
    champSelect: true,
    chat: true,
    matchmaking: true,
    lobby: true,
    login: false,
    honor: false
  }
} as LeagueClientRendererConfig)
manager.use(LoggerRenderer)
manager.use(PiniaMobxUtilsRenderer)
manager.use(SettingUtilsRenderer)
manager.use(SetupInAppScopeRenderer)
manager.use(WindowManagerRenderer)

export { manager }
