import { createRouter, createWebHashHistory } from 'vue-router'

import { automationRoute } from '@main-window/views/automation/route'
import { ongoingGameRoute } from '@main-window/views/ongoing-game/route'
import { playerTabsRoute } from '@main-window/views/player-tabs/route'
import { testRoute } from '@main-window/views/test/route'
import { toolkitRoute } from '@main-window/views/toolkit/route'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'root',
      redirect: { name: playerTabsRoute.name }
    },
    playerTabsRoute,
    ongoingGameRoute,
    toolkitRoute,
    automationRoute,
    testRoute
  ]
})
