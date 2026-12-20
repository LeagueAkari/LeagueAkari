import { toQq101ClassicPosition, toQq101Position } from '@shared/data-adapter/qq101/protocol'
import type { Qq101DataSource } from '@shared/data-sources/qq101'
import type { Qq101RiftQuery } from '@shared/http-api-axios-helper/qq101'
import type { Qq101ChampionDataPreferences } from '@shared/types/champion-data'
import QuickLRU from 'quick-lru'

import type {
  MayhemRankData,
  Qq101ChampionDataOverview,
  Qq101MayhemBoard,
  Qq101OverviewQuery,
  Qq101RiftSectionKey,
  Qq101RiftSections
} from './types'

type VersionBoard = Exclude<Qq101MayhemBoard, { board: 'synergies' }>

const MAYHEM_CACHE_MS = 10 * 60 * 1000

export class Qq101ChampionDataLoader {
  private readonly _boards = new QuickLRU<string, MayhemRankData[]>({
    maxSize: 24,
    maxAge: MAYHEM_CACHE_MS
  })
  private _versions?: { names: string[]; defaultPatch?: string; expiresAt: number }

  constructor(private readonly _api: Qq101DataSource) {}

  loadPatches(signal: AbortSignal) {
    return this._api.getPatches({ signal })
  }

  async resolveQuery(
    preferences: Qq101ChampionDataPreferences,
    signal: AbortSignal,
    board: Qq101MayhemBoard['board'] = 'champions'
  ): Promise<{
    query: Qq101OverviewQuery
    patches: string[]
  }> {
    if (preferences.mode === 'aram_mayhem') {
      if (board === 'synergies') {
        return { query: { ...preferences, mode: 'aram_mayhem' }, patches: [] }
      }

      const versions = await this.resolveMayhemPatch(signal, preferences.patch)
      return {
        query: { ...preferences, mode: 'aram_mayhem', patch: versions.patch },
        patches: versions.patches
      }
    }

    if (preferences.mode !== 'ranked') {
      return { query: { ...preferences, mode: preferences.mode, patch: null }, patches: [] }
    }

    const patches = (await this.loadPatches(signal)).map((patch) => patch.name)

    const patch =
      preferences.patch !== null && patches.includes(preferences.patch)
        ? preferences.patch
        : patches[0]

    if (!patch) {
      throw new Error('QQ101 patch list is empty')
    }

    return { query: { ...preferences, mode: 'ranked', patch }, patches }
  }

  loadClassicLanes(signal: AbortSignal) {
    return this._api.getClassicLanes({ signal })
  }

  get mayhem() {
    return this._api.mayhem
  }

  async resolveMayhemPatch(signal: AbortSignal, selected?: string | null) {
    if (!this._versions || this._versions.expiresAt <= Date.now()) {
      const list = await this.loadPatches(signal)
      signal.throwIfAborted()

      const names = list.map((p) => p.name).filter((name) => /^\d{1,2}\.\d{1,2}$/.test(name))
      if (!names.length) {
        throw new Error('QQ101 patch list is empty')
      }

      this._versions = { names, expiresAt: Date.now() + MAYHEM_CACHE_MS }
    }

    const versions = this._versions
    const patches = versions.names.slice(0, 2)
    let patch = selected && versions.names.includes(selected) ? selected : versions.defaultPatch

    if (!patch) {
      // 只在首次选版时探测最近三个英雄榜。
      for (const candidate of versions.names.slice(0, 3)) {
        const rows = await this._loadBoard({ board: 'champions' }, candidate, signal)
        signal.throwIfAborted()

        if (rows.length) {
          patch = candidate
          break
        }
      }

      patch ??= versions.names[0]
      versions.defaultPatch = patch
    }

    if (!patches.includes(patch)) {
      patches.unshift(patch)
    }

    return { patch, patches }
  }

  private async _loadBoard(
    selection: VersionBoard,
    patch: string,
    signal: AbortSignal,
    refresh = false
  ) {
    const key = JSON.stringify([patch, selection])
    if (refresh) {
      this._boards.delete(key)
    }

    const cached = this._boards.get(key)
    if (cached) {
      return cached
    }

    let rows: MayhemRankData[]
    switch (selection.board) {
      case 'augments':
        rows = await this.mayhem.augments(patch, signal, selection.rarity)
        break
      case 'items':
        rows = await this.mayhem.items(patch, signal, selection.itemType)
        break
      case 'champions':
        rows = await this.mayhem.champions(patch, signal)
        break
    }

    if (!signal.aborted && rows.length) {
      this._boards.set(key, rows)
    }

    return rows
  }

  loadRiftSection<K extends Qq101RiftSectionKey>(
    key: K,
    query: Qq101RiftQuery,
    championId: number,
    signal: AbortSignal
  ): Promise<Qq101RiftSections[K]> {
    const options = { signal }
    const requests: { [P in Qq101RiftSectionKey]: () => Promise<Qq101RiftSections[P]> } = {
      positions: () => this._api.getPositions(query, championId, options),
      matchups: () => this._api.getMatchups(query, championId, options),
      synergies: () => this._api.getSynergies(query, championId, options),
      summonerSpells: () => this._api.getSummonerSpells(query, championId, options),
      skillOrder: () => this._api.getSkillOrder(query, championId, options),
      build: () => this._api.getBuild(query, championId, options),
      runes: () => this._api.getRunes(query, championId, options),
      trend: () => this._api.getTrend(query, championId, options),
      tierStats: () => this._api.getTierStats(query, championId, options),
      durations: () => this._api.getDurations(query, championId, options),
      jungle: () => this._api.getJungleRoutes(query, championId, options)
    }

    return requests[key]()
  }

  async loadOverview(
    query: Qq101OverviewQuery,
    signal: AbortSignal,
    selection: Qq101MayhemBoard = { board: 'champions' },
    refresh = false
  ): Promise<Qq101ChampionDataOverview> {
    if (query.mode === 'ranked') {
      const data = await this._api.getTierList(this._riftQuery(query, query.patch), { signal })

      return { mode: 'ranked', data }
    }

    if (query.mode === 'aram') {
      const data = await this._loadDatedChampions(
        (date) => this._api.getAramChampions(date, { signal }),
        signal
      )
      return { mode: 'aram', data }
    }

    if (query.mode === 'classic') {
      const data = await this._api.getClassicTierList(toQq101ClassicPosition(query.position), {
        signal
      })

      return { mode: 'classic', data }
    }

    if (selection.board === 'synergies') {
      const data = await this._api.getMayhemPairSynergies(selection.query, { signal })

      return { mode: 'aram_mayhem', board: 'synergies', data }
    }

    const versions = this._versions?.names ?? []
    const index = versions.indexOf(query.patch!)
    const previousPatch = index >= 0 ? versions[index + 1] : undefined
    const [rows, previous] = await Promise.all([
      this._loadBoard(selection, query.patch!, signal, refresh),
      previousPatch
        ? this._loadBoard(selection, previousPatch, signal).catch((error) => {
            if (signal.aborted) {
              throw error
            }

            return []
          })
        : []
    ])

    const ranks = new Map(previous.map((row) => [row.id, row.rank] as const))

    const data = rows.map((row) => {
      const before = ranks.get(row.id)

      return { ...row, change: before === undefined ? null : before - row.rank }
    })

    return { mode: 'aram_mayhem', board: selection.board, data }
  }

  private _dateBefore(days: number) {
    // QQ101 daily snapshots use China's calendar day, independent of OS timezone.
    return new Date(Date.now() + 8 * 60 * 60 * 1000 - days * 86400000)
      .toISOString()
      .slice(0, 10)
      .replaceAll('-', '')
  }

  private async _loadDatedChampions<T extends { champions: unknown[] }>(
    load: (date: string) => Promise<T>,
    signal: AbortSignal
  ) {
    const data = await load(this._dateBefore(1))
    signal.throwIfAborted()

    return data
  }

  private _riftQuery(preferences: Qq101ChampionDataPreferences, patch: string): Qq101RiftQuery {
    return {
      patch,
      tier: preferences.tier,
      position: toQq101Position(preferences.position)
    }
  }
}
