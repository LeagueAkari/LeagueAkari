import type { Qq101RendererContext } from '@secondary-window/qq101/source-context'
import type { MayhemKind } from '@shared/data-adapter/qq101/mayhem'
import type { CurrentGameUnavailableReason } from '@shared/shards/champion-data/automation'
import { formatError } from '@shared/utils/errors'
import { isAbortError } from '@shared/utils/queue-keeper'
import isEqual from 'lodash/isEqual'

import { CHAMPION_DATA_RENDERER_NAMESPACE } from '../context'
import type { Qq101ChampionDataLoader } from './data-loader'
import { Qq101DetailsController, loadingDetailView } from './details-controller'
import type {
  Qq101CurrentGameQuery,
  Qq101DetailSectionKey,
  Qq101HeroQuery,
  Qq101Page
} from './types'

export class Qq101PagesController {
  private _pageSequence = 0
  private readonly _details = new Map<string, Qq101DetailsController>()
  private readonly _versionRequests = new Map<string, AbortController>()

  constructor(
    private readonly _context: Qq101RendererContext,
    private readonly _loader: Qq101ChampionDataLoader
  ) {}

  private get _state() {
    return this._context.state
  }

  private get _enabled() {
    return this._context.canRequest
  }

  get currentGamePage() {
    return this._state.pages.items.find((page) => page.currentGame) ?? null
  }

  async syncCurrentGamePage(
    championId: number,
    query: Qq101CurrentGameQuery,
    reason: CurrentGameUnavailableReason | null
  ) {
    if (!this._enabled) {
      return
    }

    const previous = this.currentGamePage
    const currentGame = { requestedQuery: query, unavailableReason: reason }
    if (previous?.entityId === championId && isEqual(previous.currentGame, currentGame)) {
      return
    }

    const id = previous?.id ?? `qq101-${++this._pageSequence}`
    const page: Qq101Page = {
      id,
      entityId: championId,
      query: null,
      currentGame,
      view: null,
      modeChange: { status: 'idle' }
    }

    if (previous) {
      this._replace(page)
    } else {
      this._createDetails(id)
      this._state.pages.items = [page, ...this._state.pages.items]
      this.activate(id)
    }

    return this._loadHeroMode(page, query)
  }

  async changeHeroMode(id: string, mode: 'ranked' | 'aram_mayhem') {
    const page = this._state.pages.items.find((p) => p.id === id)
    if (!page || page.currentGame) {
      return
    }

    if (mode === 'aram_mayhem') {
      return this._loadHeroMode(page, { mode })
    }

    const query = { mode, tier: 255, position: null } as const
    const patch = this._state.patches[0]

    if (patch) {
      return this.updateHero(id, { ...query, patch })
    }

    return this._loadHeroMode(page, query)
  }

  private async _loadHeroMode(page: Qq101Page, requested: Qq101CurrentGameQuery) {
    const { id, entityId, currentGame } = page
    this.cancelVersionRequest(id)

    let view = page.view
    if (currentGame) {
      this._details.get(id)?.close()

      if (currentGame.unavailableReason || !this._enabled) {
        return
      }

      view = page.query ? loadingDetailView(entityId, page.query, undefined, page.view) : null
    }

    const request = new AbortController()
    this._versionRequests.set(id, request)
    this._replace({ ...page, view, modeChange: { status: 'loading' } })

    const { signal } = request
    let query: Qq101HeroQuery

    try {
      if (requested.mode === 'ranked') {
        const patches = await this._loader.loadPatches(signal)
        signal.throwIfAborted()

        if (!patches.length) {
          throw new Error('QQ101 patch list is empty')
        }

        this._state.patches = patches.map((p) => p.name)
        query = { ...requested, patch: patches[0].name }
      } else {
        const { patch, patches } = await this._loader.resolveMayhemPatch(signal)
        signal.throwIfAborted()

        this._state.mayhemPatches = patches
        query = { mode: 'aram_mayhem', kind: 'champion', patch }
      }
    } catch (error) {
      if (signal.aborted || isAbortError(error)) {
        return
      }

      const message = formatError(error)
      this._context.logger.warn(
        CHAMPION_DATA_RENDERER_NAMESPACE,
        `QQ101 hero mode failed for champion ${entityId}`,
        requested,
        message
      )

      const current = this._state.pages.items.find((p) => p.id === id)!
      this._replace({
        ...current,
        view: currentGame ? null : current.view,
        modeChange: { status: 'error', message }
      })

      return
    } finally {
      if (!signal.aborted) {
        this._versionRequests.delete(id)
      }
    }

    if (!currentGame) {
      return this.updateHero(id, query)
    }

    this._replace({ ...page, query, view, modeChange: { status: 'idle' } })
    await this._details.get(id)?.select(entityId)
  }

  removeCurrentGamePage() {
    const page = this.currentGamePage
    if (page) {
      this._removePage(page.id)
    }
  }

  activate(id: string) {
    if (id === 'rankings' || this._state.pages.items.some((p) => p.id === id)) {
      this.cancelVersionRequest('rankings')
      this._state.pages.activeId = id
    }
  }

  private _replace(page: Qq101Page) {
    this._state.pages.items = this._state.pages.items.map((p) => (p.id === page.id ? page : p))
  }

  async openChampion(championId: number, position?: string, originId?: string) {
    if (!this._enabled) {
      return
    }

    const origin = this._state.pages.items.find((p) => p.id === originId)
    const query = origin?.query ?? this._state.loadedPreferences

    if (query?.mode === 'ranked') {
      return this._open(championId, {
        mode: 'ranked',
        patch: query.patch,
        tier: query.tier,
        position: position ?? null
      })
    }

    if (query?.mode !== 'aram_mayhem') {
      return
    }

    if (query.patch) {
      return this.openMayhem('champion', championId, query.patch)
    }

    // 搭档日榜本身没有版本，首次打开英雄时才选版。
    if (this._state.isLoading) {
      return
    }

    const request = new AbortController()
    this._versionRequests.set('rankings', request)
    this._state.isLoading = true

    let version
    try {
      version = await this._loader.resolveMayhemPatch(request.signal)
    } catch (error) {
      if (!request.signal.aborted) {
        this._state.error = formatError(error)
        this._context.logger.warn('QQ101 partner hero version failed', this._state.error)
      }

      return
    } finally {
      if (!request.signal.aborted) {
        this._versionRequests.delete('rankings')
        this._state.isLoading = false
      }
    }

    if (!request.signal.aborted) {
      this._state.mayhemPatches = version.patches

      return this.openMayhem('champion', championId, version.patch)
    }
  }

  cancelVersionRequest(id: string) {
    const request = this._versionRequests.get(id)
    if (!request) {
      return
    }

    request.abort()
    this._versionRequests.delete(id)

    if (id === 'rankings') {
      this._state.isLoading = false
    }
  }

  openMayhem(kind: MayhemKind, entityId: number, patch: string) {
    return this._open(entityId, { mode: 'aram_mayhem', kind, patch })
  }

  private async _open(entityId: number, query: Qq101HeroQuery) {
    if (!this._enabled) {
      return
    }

    const existing = this._state.pages.items.find(
      (p) => !p.currentGame && p.entityId === entityId && isEqual(p.query, query)
    )
    if (existing) {
      this.activate(existing.id)
      return
    }

    const id = `qq101-${++this._pageSequence}`
    const page: Qq101Page = {
      id,
      entityId,
      query,
      view: null,
      modeChange: { status: 'idle' }
    }

    this._state.pages.items = [...this._state.pages.items, page]
    this.activate(id)

    const controller = this._createDetails(id)
    await controller.select(entityId)
  }

  private _createDetails(id: string) {
    const controller = new Qq101DetailsController(this._context, this._loader, id)

    this._details.set(id, controller)
    return controller
  }

  async updateHero(id: string, query: Qq101HeroQuery) {
    const page = this._state.pages.items.find((p) => p.id === id)
    if (!page || page.currentGame) {
      return
    }

    this.cancelVersionRequest(id)

    const position =
      page.query && isEqual(page.query, query) && page.view?.mode === 'ranked'
        ? page.view.position
        : undefined

    this._replace({ ...page, query, modeChange: { status: 'idle' } })
    await this._details.get(id)?.select(page.entityId, position ?? undefined)
  }

  getRecommendedRunes() {
    const page = this.currentGamePage

    return page ? this.getRuneSelection(page.id, 0)?.runes : undefined
  }

  getRuneSelection(id: string, index: number) {
    if (!this._enabled) {
      return null
    }

    const page = this._state.pages.items.find((p) => p.id === id)
    const view = page?.view
    if (view?.mode !== 'ranked' || view.sections.runes.status !== 'ready') {
      return null
    }

    const rune = view.sections.runes.data.pages[index]
    if (!rune) {
      return null
    }

    return {
      championId: view.championId,
      runes: {
        primaryStyleId: rune.primaryStyleId,
        subStyleId: rune.secondaryStyleId,
        selectedPerkIds: [...rune.primaryRuneIds, ...rune.secondaryRuneIds, ...rune.statShardIds]
      }
    }
  }

  changeAugmentStage(id: string, stage: number | 'all') {
    return this._details.get(id)?.changeAugmentStage(stage)
  }

  retry(id: string, key: Qq101DetailSectionKey) {
    return this._details.get(id)?.retry(key)
  }

  async refresh(id = this._state.pages.activeId) {
    const page = this._state.pages.items.find((p) => p.id === id)
    if (page?.currentGame) {
      return this._loadHeroMode(page, page.currentGame.requestedQuery)
    }

    if (page?.query) {
      return this.updateHero(id, page.query)
    }
  }

  close(id: string) {
    if (this._state.pages.items.some((p) => p.id === id && p.currentGame)) {
      return
    }

    this._removePage(id)
  }

  private _removePage(id: string) {
    const index = this._state.pages.items.findIndex((p) => p.id === id)
    if (index < 0) {
      return
    }

    this._details.get(id)?.close()
    this._details.delete(id)

    this.cancelVersionRequest(id)

    this._state.pages.items = this._state.pages.items.filter((p) => p.id !== id)

    if (this._state.pages.activeId === id) {
      this.activate(this._state.pages.items[Math.max(0, index - 1)]?.id ?? 'rankings')
    }
  }

  reorder(ids: string[]) {
    const pages = new Map(this._state.pages.items.map((page) => [page.id, page]))
    if (
      ids.length !== pages.size ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !pages.has(id))
    ) {
      throw new Error('Invalid QQ101 tab order')
    }

    const ordered = ids.map((id) => pages.get(id)!)
    this._state.pages.items = [
      ...ordered.filter((p) => p.currentGame),
      ...ordered.filter((p) => !p.currentGame)
    ]
  }

  clear() {
    for (const page of this._state.pages.items) {
      this._removePage(page.id)
    }

    this.activate('rankings')
  }
}
