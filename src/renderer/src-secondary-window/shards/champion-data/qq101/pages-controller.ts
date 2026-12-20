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
  private _pairRequest: AbortController | null = null
  private _pageSequence = 0
  private readonly _details = new Map<string, Qq101DetailsController>()
  private readonly _modeChanges = new Map<string, AbortController>()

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
      this._state.pages.items = [page, ...this._state.pages.items]
      this.activate(id)
    }

    return this._loadCurrentGamePage()
  }

  private async _loadCurrentGamePage() {
    const page = this.currentGamePage
    if (!page?.currentGame || !this._enabled) {
      return
    }

    this._details.get(page.id)?.close()
    this._modeChanges.get(page.id)?.abort()

    if (page.currentGame.unavailableReason) {
      return
    }

    const request = new AbortController()
    this._modeChanges.set(page.id, request)

    const pendingView = page.query
      ? loadingDetailView(page.entityId, page.query, undefined, page.view)
      : null

    this._replace({ ...page, view: pendingView, modeChange: { status: 'loading' } })

    try {
      const requestedQuery = page.currentGame.requestedQuery
      let query: Qq101HeroQuery

      if (requestedQuery.mode === 'ranked') {
        const patches = await this._loader.loadPatches(request.signal)
        if (request.signal.aborted) {
          return
        }

        if (!patches[0]) {
          throw new Error('QQ101 patch list is empty')
        }

        this._state.patches = patches.map((patch) => patch.name)
        query = { ...requestedQuery, patch: patches[0].name }
      } else {
        const { patch, patches } = await this._loader.resolveMayhemPatch(request.signal)
        if (request.signal.aborted) {
          return
        }

        this._state.mayhemPatches = patches
        query = { mode: 'aram_mayhem', kind: 'champion', patch }
      }

      this._replace({ ...page, query, view: pendingView, modeChange: { status: 'idle' } })

      await this._createDetails(page.id).select(page.entityId)
    } catch (error) {
      if (request.signal.aborted || isAbortError(error)) {
        return
      }

      const current = this.currentGamePage
      if (current?.id === page.id) {
        const message = formatError(error)
        this._context.logger.warn(
          CHAMPION_DATA_RENDERER_NAMESPACE,
          `QQ101 current game page failed for champion ${page.entityId}`,
          page.currentGame.requestedQuery,
          message
        )
        this._replace({ ...current, view: null, modeChange: { status: 'error', message } })
      }
    }
  }

  removeCurrentGamePage() {
    const page = this.currentGamePage
    if (page) {
      this._removePage(page.id)
    }
  }

  activate(id: string) {
    if (id === 'rankings' || this._state.pages.items.some((p) => p.id === id)) {
      this.cancelPairRequest()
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
    const preferences = this._state.loadedPreferences
    let query: Qq101HeroQuery

    if (origin?.query) {
      query =
        origin.query.mode === 'ranked'
          ? { ...origin.query, position: position ?? null }
          : { ...origin.query, kind: 'champion' }
    } else if (preferences?.mode === 'aram_mayhem') {
      if (!preferences.patch) {
        return this._openFromPairs(championId)
      }

      query = { mode: 'aram_mayhem', patch: preferences.patch, kind: 'champion' }
    } else if (preferences?.mode === 'ranked') {
      query = {
        mode: 'ranked',
        patch: preferences.patch,
        tier: preferences.tier,
        position: position ?? null
      }
    } else {
      return
    }

    return this._open(championId, query)
  }

  cancelPairRequest() {
    if (this._pairRequest) {
      this._pairRequest.abort()
      this._pairRequest = null
      this._state.isLoading = false
    }
  }

  private async _openFromPairs(championId: number) {
    if (this._state.isLoading) {
      return
    }

    this._state.isLoading = true
    this._pairRequest = new AbortController()
    const { signal } = this._pairRequest

    let version
    try {
      version = await this._loader.resolveMayhemPatch(signal)
    } catch (error) {
      if (!signal.aborted) {
        const message = formatError(error)
        this._context.logger.warn('QQ101 partner hero version failed', message)
        this._state.error = message
      }

      return
    } finally {
      if (!signal.aborted) {
        this._pairRequest = null
        this._state.isLoading = false
      }
    }

    if (signal.aborted) {
      return
    }

    this._state.mayhemPatches = version.patches

    return this.openMayhem('champion', championId, version.patch)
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

    this._modeChanges.get(id)?.abort()
    const position =
      page.query && isEqual(page.query, query) && page.view?.mode === 'ranked'
        ? page.view.position
        : undefined

    this._replace({ ...page, query, modeChange: { status: 'idle' } })
    await this._details.get(id)?.select(page.entityId, position ?? undefined)
  }

  async changeHeroMode(id: string, mode: 'ranked' | 'aram_mayhem') {
    const page = this._state.pages.items.find((p) => p.id === id)
    if (!page || page.currentGame) {
      return
    }

    const rankedQuery = { mode: 'ranked', tier: 255, position: null } as const
    const cachedPatch = this._state.patches[0]
    if (mode === 'ranked' && cachedPatch) {
      return this.updateHero(id, { ...rankedQuery, patch: cachedPatch })
    }

    this._modeChanges.get(id)?.abort()

    const controller = new AbortController()
    this._modeChanges.set(id, controller)
    this._replace({ ...page, modeChange: { status: 'loading' } })

    try {
      if (mode === 'aram_mayhem') {
        const { patch, patches } = await this._loader.resolveMayhemPatch(controller.signal)
        if (controller.signal.aborted) {
          return
        }

        this._state.mayhemPatches = patches
        this._modeChanges.delete(id)

        return this.updateHero(id, { mode, patch, kind: 'champion' })
      }

      const patches = await this._loader.loadPatches(controller.signal)
      if (controller.signal.aborted) {
        return
      }

      if (!patches[0]) {
        throw new Error('QQ101 patch list is empty')
      }

      this._state.patches = patches.map((p) => p.name)
      this._modeChanges.delete(id)

      return this.updateHero(id, { ...rankedQuery, patch: patches[0].name })
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) {
        return
      }

      const message = formatError(error)
      this._context.logger.warn('QQ101 hero mode change failed', message)

      const current = this._state.pages.items.find((p) => p.id === id)
      if (current) {
        this._replace({ ...current, modeChange: { status: 'error', message } })
      }
    }
  }

  getRecommendedRunes() {
    const page = this.currentGamePage
    const section = page?.view?.mode === 'ranked' ? page.view.sections.runes : null
    if (!page || section?.status !== 'ready') {
      return undefined
    }

    return this.getRuneSelection(page.id, 0)?.runes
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
      return this._loadCurrentGamePage()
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

    this._modeChanges.get(id)?.abort()
    this._modeChanges.delete(id)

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
    this.cancelPairRequest()

    for (const page of [...this._state.pages.items]) {
      this._removePage(page.id)
    }

    this.activate('rankings')
  }
}
