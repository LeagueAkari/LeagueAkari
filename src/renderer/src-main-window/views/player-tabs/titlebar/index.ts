import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'

import type { TitlebarOptions } from '@main-window/components/titlebar/context'
import { usePlayerTabsStore } from '@main-window/shards/player-tabs/store'

export { default as PlayerTabsTitlebar } from './PlayerTabsTitlebar.vue'
export { default as PlayerTabStrip } from './PlayerTabStrip.vue'
export type { PlayerTabStripItem } from './types'

export function getPlayerTabsTitlebarConfig(): TitlebarOptions {
  const client = useLeagueClientStore()
  const playerTabs = usePlayerTabsStore()
  const visible = client.isConnected && playerTabs.tabs.length > 0

  return { bottomDivider: visible, endSeparator: visible ? 'divider' : 'gap' }
}
