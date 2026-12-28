import commonEn from '@shared/i18n/en/common.yaml'
import activityEn from '@shared/i18n/en/renderer/activity.yaml'
import automationEn from '@shared/i18n/en/renderer/automation.yaml'
import cdTimerEn from '@shared/i18n/en/renderer/cd-timer.yaml'
import gameAssetsEn from '@shared/i18n/en/renderer/game-assets.yaml'
import leagueClientEn from '@shared/i18n/en/renderer/league-client.yaml'
import matchCardEn from '@shared/i18n/en/renderer/match-card.yaml'
import notificationsEn from '@shared/i18n/en/renderer/notifications.yaml'
import ongoingGameEn from '@shared/i18n/en/renderer/ongoing-game.yaml'
import opggEn from '@shared/i18n/en/renderer/opgg.yaml'
import playerEn from '@shared/i18n/en/renderer/player.yaml'
import qq101En from '@shared/i18n/en/renderer/qq101.yaml'
import rankedEn from '@shared/i18n/en/renderer/ranked.yaml'
import selfImprovementEn from '@shared/i18n/en/renderer/self-improvement.yaml'
import settingsEn from '@shared/i18n/en/renderer/settings.yaml'
import shellEn from '@shared/i18n/en/renderer/shell.yaml'
import tabBarEn from '@shared/i18n/en/renderer/tab-bar.yaml'
import toolkitEn from '@shared/i18n/en/renderer/toolkit.yaml'
import commonZhCN from '@shared/i18n/zh-CN/common.yaml'
import activityZhCN from '@shared/i18n/zh-CN/renderer/activity.yaml'
import automationZhCN from '@shared/i18n/zh-CN/renderer/automation.yaml'
import cdTimerZhCN from '@shared/i18n/zh-CN/renderer/cd-timer.yaml'
import gameAssetsZhCN from '@shared/i18n/zh-CN/renderer/game-assets.yaml'
import leagueClientZhCN from '@shared/i18n/zh-CN/renderer/league-client.yaml'
import matchCardZhCN from '@shared/i18n/zh-CN/renderer/match-card.yaml'
import notificationsZhCN from '@shared/i18n/zh-CN/renderer/notifications.yaml'
import ongoingGameZhCN from '@shared/i18n/zh-CN/renderer/ongoing-game.yaml'
import opggZhCN from '@shared/i18n/zh-CN/renderer/opgg.yaml'
import playerZhCN from '@shared/i18n/zh-CN/renderer/player.yaml'
import qq101ZhCN from '@shared/i18n/zh-CN/renderer/qq101.yaml'
import rankedZhCN from '@shared/i18n/zh-CN/renderer/ranked.yaml'
import selfImprovementZhCN from '@shared/i18n/zh-CN/renderer/self-improvement.yaml'
import settingsZhCN from '@shared/i18n/zh-CN/renderer/settings.yaml'
import shellZhCN from '@shared/i18n/zh-CN/renderer/shell.yaml'
import tabBarZhCN from '@shared/i18n/zh-CN/renderer/tab-bar.yaml'
import toolkitZhCN from '@shared/i18n/zh-CN/renderer/toolkit.yaml'
import i18next from 'i18next'

function mergeRendererResources(...resources: Record<string, unknown>[]) {
  const merged: Record<string, unknown> = {}

  for (const resource of resources) {
    for (const [key, value] of Object.entries(resource)) {
      if (key in merged) {
        throw new Error(`Duplicate renderer i18n root: ${key}`)
      }

      merged[key] = value
    }
  }

  return merged
}

const rendererEn = mergeRendererResources(
  tabBarEn,
  shellEn,
  settingsEn,
  automationEn,
  leagueClientEn,
  rankedEn,
  matchCardEn,
  playerEn,
  toolkitEn,
  selfImprovementEn,
  gameAssetsEn,
  ongoingGameEn,
  activityEn,
  opggEn,
  qq101En,
  cdTimerEn,
  notificationsEn
)

const rendererZhCN = mergeRendererResources(
  tabBarZhCN,
  shellZhCN,
  settingsZhCN,
  automationZhCN,
  leagueClientZhCN,
  rankedZhCN,
  matchCardZhCN,
  playerZhCN,
  toolkitZhCN,
  selfImprovementZhCN,
  gameAssetsZhCN,
  ongoingGameZhCN,
  activityZhCN,
  opggZhCN,
  qq101ZhCN,
  cdTimerZhCN,
  notificationsZhCN
)

i18next.init({
  lng: 'en',
  fallbackLng: 'zh-CN',
  debug: import.meta.env.DEV,
  interpolation: {
    escapeValue: false
  },
  ns: ['renderer', 'common'],
  defaultNS: 'renderer',
  resources: {
    'zh-CN': {
      renderer: rendererZhCN,
      common: commonZhCN
    },
    en: {
      renderer: rendererEn,
      common: commonEn
    }
  }
})

export { i18next }
