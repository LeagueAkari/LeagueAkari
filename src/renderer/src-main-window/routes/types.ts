import type { RouteMeta, RouteRecordRaw } from 'vue-router'

import type { TitlebarConfig } from '@main-window/components/titlebar/context'

declare module 'vue-router' {
  interface RouteMeta {
    titlebar: TitlebarConfig
  }
}

export type MainWindowPageRoute = RouteRecordRaw & { meta: RouteMeta }
