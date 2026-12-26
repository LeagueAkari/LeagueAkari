import { type InjectionKey, inject, provide } from 'vue'

export interface TitlebarContext {
  readonly width: number
  readonly contentWidth: number
  readonly compact: boolean
}

export interface TitlebarOptions {
  bottomDivider: boolean
  endSeparator: 'none' | 'gap' | 'divider'
}

export type TitlebarConfig = (context: TitlebarContext) => TitlebarOptions

const titlebarContextKey: InjectionKey<TitlebarContext> = Symbol('TitlebarContext')

export function provideTitlebarContext(context: TitlebarContext) {
  provide(titlebarContextKey, context)
}

export function useTitlebarContext() {
  return inject(titlebarContextKey)!
}
