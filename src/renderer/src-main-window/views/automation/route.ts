import { getTabbedPageTitlebarConfig } from '@main-window/components/TabbedPage.vue'
import type { MainWindowPageRoute } from '@main-window/routes/types'

import Automation from './Automation.vue'

export const automationRoute = {
  name: 'automation',
  path: '/automation/:section?',
  component: Automation,
  meta: { titlebar: getTabbedPageTitlebarConfig }
} satisfies MainWindowPageRoute
