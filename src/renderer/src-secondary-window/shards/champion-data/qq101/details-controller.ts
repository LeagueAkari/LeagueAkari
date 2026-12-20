import type { Qq101RendererContext } from '@secondary-window/qq101/source-context'
import { formatError } from '@shared/utils/errors'
import { isAbortError } from '@shared/utils/queue-keeper'
import { shallowReactive } from 'vue'

import { CHAMPION_DATA_RENDERER_NAMESPACE } from '../context'
import type { Qq101ChampionDataLoader } from './data-loader'
import type {
  MayhemSectionKey,
  Qq101DetailSectionKey,
  Qq101DetailView,
  Qq101HeroQuery,
  Qq101RiftSectionKey,
  Qq101Section
} from './types'

export function loadingDetailView(
  entityId: number,
  query: Qq101HeroQuery,
  position = query.mode === 'ranked' ? query.position : null,
  previous?: Qq101DetailView | null
): Qq101DetailView {
  const idle = { status: 'idle' } as const

  if (query.mode === 'aram_mayhem') {
    switch (query.kind) {
      case 'champion':
        return {
          ...query,
          kind: 'champion',
          entityId,
          stage:
            previous?.mode === 'aram_mayhem' && previous.kind === 'champion'
              ? previous.stage
              : 'all',
          sections: {
            summary: idle,
            heroAugments: idle,
            heroItems: idle,
            combos: idle,
            relations: idle,
            spells: idle,
            weapons: idle
          }
        }

      case 'augment':
        return {
          ...query,
          kind: 'augment',
          entityId,
          sections: {
            summary: idle,
            augmentHeroes: idle,
            timing: idle,
            relatives: idle,
            confront: idle
          }
        }

      case 'item':
        return { ...query, kind: 'item', entityId, sections: { summary: idle, itemHeroes: idle } }
    }
  }

  return {
    ...query,
    championId: entityId,
    position: position && position !== 'ALL' ? position : null,
    sections: {
      positions: idle,
      matchups: idle,
      synergies: idle,
      summonerSpells: idle,
      skillOrder: idle,
      build: idle,
      runes: idle,
      trend: idle,
      tierStats: idle,
      durations: idle,
      jungle: idle
    }
  }
}

function hasContent(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length > 0
  }

  return value !== null && typeof value === 'object' && Object.values(value).some(hasContent)
}

export class Qq101DetailsController {
  private _abortController: AbortController | null = null

  constructor(
    private readonly _context: Qq101RendererContext,
    private readonly _loader: Qq101ChampionDataLoader,
    private readonly _pageId: string
  ) {}

  private get _page() {
    return this._context.state.pages.items.find((page) => page.id === this._pageId)
  }

  private _setView(view: Qq101DetailView | null) {
    const { pages } = this._context.state

    pages.items = pages.items.map((page) => (page.id === this._pageId ? { ...page, view } : page))
  }

  close() {
    this._abortController?.abort()
    this._abortController = null

    this._setView(null)
  }

  async select(entityId: number, position?: string) {
    const page = this._page
    if (!page?.query || !this._context.canRequest) {
      return
    }

    this._abortController?.abort()
    this._abortController = new AbortController()

    const view = loadingDetailView(entityId, page.query, position, page.view)
    view.sections = shallowReactive(view.sections)

    this._setView(view)

    if (view.mode === 'ranked') {
      await this.retry('positions', true)
    } else {
      await this._loadSections(view)
    }
  }

  private async _loadSections(view: Qq101DetailView) {
    const keys = Object.keys(view.sections) as Qq101DetailSectionKey[]

    await Promise.all(keys.filter((key) => key !== 'positions').map((key) => this.retry(key)))
  }

  async changeAugmentStage(stage: number | 'all') {
    const view = this._page?.view
    if (
      view?.mode !== 'aram_mayhem' ||
      view.kind !== 'champion' ||
      view.sections.heroAugments.status === 'loading'
    ) {
      return
    }

    this._setView({ ...view, stage })

    await this.retry('heroAugments')
  }

  async retry(key: Qq101DetailSectionKey, initial = false) {
    const page = this._page
    const view = page?.view
    const signal = this._abortController?.signal

    if (!view || !signal || signal.aborted) {
      return
    }

    const sections: Partial<Record<Qq101DetailSectionKey, Qq101Section<unknown>>> = view.sections
    if (!sections[key] || sections[key].status === 'loading') {
      return
    }

    if (view.mode === 'ranked') {
      if (key !== 'positions' && !view.position) {
        return
      }

      if (key === 'jungle' && view.position !== 'JUNGLE') {
        sections.jungle = { status: 'empty' }
        return
      }
    }

    sections[key] = { status: 'loading' }

    try {
      const data = await this._loadSection(view, key, signal)
      if (signal.aborted) {
        return
      }

      sections[key] = hasContent(data) ? { status: 'ready', data } : { status: 'empty' }
    } catch (error) {
      if (signal.aborted) {
        return
      }

      if (isAbortError(error)) {
        sections[key] = { status: 'idle' }
        return
      }

      const message = formatError(error)
      this._context.logger.warn(
        CHAMPION_DATA_RENDERER_NAMESPACE,
        `QQ101 ${key} failed for entity ${page.entityId}`,
        page.query,
        message
      )

      sections[key] = { status: 'error', message }
    }

    if (view.mode !== 'ranked' || key !== 'positions') {
      return
    }

    if (view.position) {
      if (initial) {
        await this._loadSections(view)
      }

      return
    }

    const { positions } = view.sections
    if (positions.status !== 'ready') {
      return
    }

    const lanes = positions.data.positions.toSorted((a, b) => (b.share ?? -1) - (a.share ?? -1))
    const position = lanes[0]?.position
    if (position) {
      this._setView({ ...view, position })
      await this._loadSections(view)
    }
  }

  private _loadSection(view: Qq101DetailView, key: Qq101DetailSectionKey, signal: AbortSignal) {
    if (view.mode === 'ranked') {
      return this._loader.loadRiftSection(
        key as Qq101RiftSectionKey,
        { patch: view.patch, tier: view.tier, position: view.position ?? 'ALL' },
        view.championId,
        signal
      )
    }

    const section = key as MayhemSectionKey
    const { mayhem } = this._loader
    const { patch, entityId } = view

    if (section === 'summary') {
      return mayhem.summary(view.kind, patch, entityId, signal)
    }

    if (section === 'heroAugments' && view.kind === 'champion') {
      return mayhem.heroAugments(patch, entityId, signal, view.stage)
    }

    return mayhem[section](patch, entityId, signal)
  }
}
