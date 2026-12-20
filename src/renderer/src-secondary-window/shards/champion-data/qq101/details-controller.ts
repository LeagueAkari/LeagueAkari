import type { Qq101RendererContext } from '@secondary-window/qq101/source-context'
import { formatError } from '@shared/utils/errors'
import { isAbortError } from '@shared/utils/queue-keeper'
import { shallowReactive } from 'vue'

import { CHAMPION_DATA_RENDERER_NAMESPACE } from '../context'
import type { Qq101ChampionDataLoader } from './data-loader'
import type {
  MayhemSectionKey,
  MayhemView,
  Qq101DetailSectionKey,
  Qq101DetailView,
  Qq101HeroQuery,
  Qq101RiftSectionKey,
  Qq101Section
} from './types'

const SECTION_KEYS = [
  'positions',
  'matchups',
  'synergies',
  'summonerSpells',
  'skillOrder',
  'build',
  'runes',
  'trend',
  'tierStats',
  'durations',
  'jungle'
] as const

export function loadingDetailView(
  entityId: number,
  query: Qq101HeroQuery,
  position = query.mode === 'ranked' ? query.position : null,
  previous?: Qq101DetailView | null
): Qq101DetailView {
  if (query.mode === 'aram_mayhem') {
    const idle = { status: 'idle' } as const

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

  const sections = Object.fromEntries(
    SECTION_KEYS.map((key) => [key, { status: 'idle' }])
  ) as Extract<Qq101DetailView, { mode: 'ranked' }>['sections']

  return {
    mode: query.mode,
    championId: entityId,
    position: position && position !== 'ALL' ? position : null,
    patch: query.patch,
    tier: query.tier,
    sections
  }
}

function hasContent(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length > 0
  }

  if (typeof value !== 'object' || value === null) {
    return false
  }

  return Object.values(value).some((entry) =>
    Array.isArray(entry) ? entry.length > 0 : typeof entry === 'object' && hasContent(entry)
  )
}

/** Owns the selected hero's request lifetime, independently from the ranking query. */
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
    const preferences = this._page?.query

    if (!preferences || !this._context.canRequest) {
      return
    }

    this._abortController?.abort()

    const controller = new AbortController()
    this._abortController = controller

    const view = loadingDetailView(entityId, preferences, position, this._page?.view)
    if (view.mode === 'aram_mayhem') {
      view.sections = shallowReactive(view.sections)
      this._setView(view)

      const keys = Object.keys(view.sections) as MayhemSectionKey[]
      await Promise.all(keys.map((key) => this.retry(key)))
      return
    }

    this._setView(view)
    await this.retry('positions', false)

    if (controller.signal.aborted) {
      return
    }

    const current = this._page?.view
    if (current?.mode !== 'ranked' || !current.position) {
      return
    }

    await this._loadSections()
  }

  async changePosition(position: string) {
    const view = this._page?.view
    if (view?.mode !== 'ranked') {
      return
    }

    await this.select(view.championId, position)
  }

  private async _loadSections() {
    await Promise.all(
      SECTION_KEYS.filter((key) => key !== 'positions').map((key) => this.retry(key))
    )
  }

  async retry(key: Qq101DetailSectionKey, unlock = true) {
    const view = this._page?.view
    const signal = this._abortController?.signal
    if (!view || !signal || signal.aborted) {
      return
    }

    if (view.mode === 'aram_mayhem') {
      await this._loadMayhem(view, key as MayhemSectionKey, signal)

      return
    }

    if (!(key in view.sections)) {
      return
    }

    const section = key as Qq101RiftSectionKey
    if (view.sections[section].status === 'loading') {
      return
    }

    if (key !== 'positions' && !view.position) {
      return
    }

    if (key === 'jungle' && view.position !== 'JUNGLE') {
      this._setView({
        ...view,
        sections: { ...view.sections, jungle: { status: 'empty' } }
      })
      return
    }

    this._setView({
      ...view,
      sections: { ...view.sections, [key]: { status: 'loading' } }
    })

    const result = await this._run(
      () =>
        this._loader.loadRiftSection(
          section,
          {
            patch: view.patch,
            tier: view.tier,
            position: view.position ?? 'ALL'
          },
          view.championId,
          signal
        ),
      key,
      signal
    )

    const current = this._page?.view
    if (signal.aborted || current?.mode !== 'ranked') {
      return
    }

    let position = current.position
    if (
      key === 'positions' &&
      !position &&
      result.status === 'ready' &&
      'positions' in result.data
    ) {
      const positions = [...result.data.positions].sort((a, b) => (b.share ?? -1) - (a.share ?? -1))
      position = positions[0]?.position ?? null
    }

    this._setView({ ...current, position, sections: { ...current.sections, [key]: result } })

    // A successful lane retry also starts the sections that were waiting on it.
    if (unlock && !current.position && position) {
      await this._loadSections()
    }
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

  private async _loadMayhem(view: MayhemView, key: MayhemSectionKey, signal: AbortSignal) {
    const sections: Partial<Record<MayhemSectionKey, Qq101Section<unknown>>> = view.sections
    if (sections[key]?.status === 'loading') {
      return
    }

    sections[key] = { status: 'loading' }

    const { mayhem } = this._loader
    const { patch, entityId, kind } = view
    const result = await this._run<unknown>(
      () => {
        if (key === 'summary') {
          return mayhem.summary(kind, patch, entityId, signal)
        }

        if (key === 'heroAugments' && view.kind === 'champion') {
          return mayhem.heroAugments(patch, entityId, signal, view.stage)
        }

        return mayhem[key](patch, entityId, signal)
      },
      key,
      signal
    )

    if (!signal.aborted) {
      sections[key] = result
    }
  }

  private async _run<T>(
    load: () => Promise<T>,
    key: string,
    signal: AbortSignal
  ): Promise<Qq101Section<T>> {
    try {
      const data = await load()
      return hasContent(data) ? { status: 'ready', data } : { status: 'empty' }
    } catch (error) {
      if (signal.aborted || isAbortError(error)) {
        return { status: 'idle' }
      }

      const message = formatError(error)
      const page = this._page!
      this._context.logger.warn(
        CHAMPION_DATA_RENDERER_NAMESPACE,
        `QQ101 ${key} failed for entity ${page.entityId}`,
        page.query,
        message
      )

      return { status: 'error', message }
    }
  }
}
