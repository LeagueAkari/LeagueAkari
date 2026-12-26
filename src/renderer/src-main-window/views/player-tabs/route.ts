import type { MainWindowPageRoute } from '@main-window/routes/types'

import PlayerTabs from './PlayerTabs.vue'
import { PlayerTabsTitlebar, getPlayerTabsTitlebarConfig } from './titlebar'

export const playerTabsRoute = {
  name: 'player-tabs',
  path: '/player-tabs/:sgpServerId?/:puuid?',
  components: { default: PlayerTabs, titlebar: PlayerTabsTitlebar },
  meta: { titlebar: getPlayerTabsTitlebarConfig }
} satisfies MainWindowPageRoute
