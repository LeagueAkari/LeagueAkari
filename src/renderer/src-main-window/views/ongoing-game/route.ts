import type { MainWindowPageRoute } from '@main-window/routes/types'

import OngoingGame from './OngoingGame.vue'
import { OngoingGameTitlebar, getOngoingGameTitlebarConfig } from './titlebar'

export const ongoingGameRoute = {
  name: 'ongoing-game',
  path: '/ongoing-game',
  components: { default: OngoingGame, titlebar: OngoingGameTitlebar },
  meta: { titlebar: getOngoingGameTitlebarConfig }
} satisfies MainWindowPageRoute
