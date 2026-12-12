import type { Qq101RendererContext } from '@secondary-window/qq101/source-context'
import { formatError } from '@shared/utils/errors'
import { isAbortError } from '@shared/utils/queue-keeper'

import { CHAMPION_DATA_RENDERER_NAMESPACE } from '../context'
import type { Qq101ChampionDataLoader } from './data-loader'
import type { Qq101DetailSectionKey, Qq101DetailView, Qq101HeroQuery, Qq101Section } from './types'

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
  championId: number,
  query: Qq101HeroQuery,
  position = query.mode === 'ranked' ? query.position : null
): Qq101DetailView {
  if (query.mode === 'aram_mayhem') {
    return {
      mode: query.mode,
      championId,
      summary: { status: 'idle' },
      recommendations: { status: 'idle' }
    }
  }

  const sections = Object.fromEntries(
    SECTION_KEYS.map((key) => [key, { status: 'idle' }])
  ) as Extract<Qq101DetailView, { mode: 'ranked' }>['sections']

  return {
    mode: query.mode,
    championId,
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

  async select(championId: number, position?: string) {
    const preferences = this._page?.query

    if (!preferences || !this._context.canRequest) {
      return
    }

    this._abortController?.abort()

    const controller = new AbortController()
    this._abortController = controller

    const view = loadingDetailView(championId, preferences, position)
    this._setView(view)

    if (view.mode === 'aram_mayhem') {
      await Promise.all([this.retry('recommendations'), this.retry('summary')])
      return
    }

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
      if (key === 'summary') {
        if (view.summary.status === 'loading') {
          return
        }

        this._setView({ ...view, summary: { status: 'loading' } })

        const summary = await this._run(
          () => this._loader.loadMayhemSummary(view.championId, signal),
          key,
          signal
        )
        const current = this._page?.view
        if (!signal.aborted && current?.mode === 'aram_mayhem') {
          this._setView({ ...current, summary })
        }

        return
      }

      if (key !== 'recommendations' || view.recommendations.status === 'loading') {
        return
      }

      this._setView({ ...view, recommendations: { status: 'loading' } })

      const result = await this._run(
        () => this._loader.loadMayhemDetails(view.championId, signal),
        key,
        signal
      )
      const current = this._page?.view
      if (!signal.aborted && current?.mode === 'aram_mayhem') {
        this._setView({ ...current, recommendations: result })
      }

      return
    }

    if (key === 'recommendations' || key === 'summary' || view.sections[key].status === 'loading') {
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
          key,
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
        `QQ101 ${key} failed for champion ${page.championId}`,
        page.query,
        message
      )

      return { status: 'error', message }
    }
  }
}
