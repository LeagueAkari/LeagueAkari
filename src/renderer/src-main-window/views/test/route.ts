import { getTabbedPageTitlebarConfig } from '@main-window/components/TabbedPage.vue'
import type { MainWindowPageRoute } from '@main-window/routes/types'

import Test from './Test.vue'

export const testRoute = {
  name: 'test',
  path: '/test/:section?',
  component: Test,
  meta: { titlebar: getTabbedPageTitlebarConfig }
} satisfies MainWindowPageRoute
