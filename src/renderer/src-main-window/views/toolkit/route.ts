import { getTabbedPageTitlebarConfig } from '@main-window/components/TabbedPage.vue'
import type { MainWindowPageRoute } from '@main-window/routes/types'

import Toolkit from './Toolkit.vue'

export const toolkitRoute = {
  name: 'toolkit',
  path: '/toolkit/:section?',
  component: Toolkit,
  meta: { titlebar: getTabbedPageTitlebarConfig }
} satisfies MainWindowPageRoute
