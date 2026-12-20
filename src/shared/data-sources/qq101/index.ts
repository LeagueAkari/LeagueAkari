import {
  parseQq101AramChampions,
  parseQq101Build,
  parseQq101ClassicLanes,
  parseQq101ClassicTierList,
  parseQq101Durations,
  parseQq101JungleRoutes,
  parseQq101Matchups,
  parseQq101MayhemAugments,
  parseQq101MayhemChampions,
  parseQq101MayhemDetails,
  parseQq101MayhemPairSynergies,
  parseQq101Patches,
  parseQq101Positions,
  parseQq101Runes,
  parseQq101SkillOrder,
  parseQq101SummonerSpells,
  parseQq101Synergies,
  parseQq101TierList,
  parseQq101TierStats,
  parseQq101Trend
} from '@shared/data-adapter/qq101/protocol'
import type {
  Qq101ClassicPosition,
  Qq101HttpApiAxiosHelper,
  Qq101PairQuery,
  Qq101RequestOptions,
  Qq101RiftQuery
} from '@shared/http-api-axios-helper/qq101'
import PQueue from 'p-queue'

import { MayhemDataSource } from './mayhem'

/** Fetch QQ101 responses and expose only decoded Akari objects. */
export class Qq101DataSource {
  private readonly _queue = new PQueue({ concurrency: 4 })

  readonly mayhem: MayhemDataSource

  constructor(private readonly _http: Qq101HttpApiAxiosHelper) {
    this.mayhem = new MayhemDataSource(_http, this._queue)
  }

  async getPatches(options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getPatches(options), {
      signal: options.signal
    })

    return parseQq101Patches(response.data)
  }

  async getClassicLanes(options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getClassicLanes(options), {
      signal: options.signal
    })

    return parseQq101ClassicLanes(response.data)
  }

  async getJungleRoutes(
    query: Qq101RiftQuery,
    championId: number,
    options: Qq101RequestOptions = {}
  ) {
    const response = await this._queue.add(
      () => this._http.getJungleRoutes(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101JungleRoutes(response.data, championId)
  }

  async getMayhemDetails(championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getMayhemDetails(championId, options), {
      signal: options.signal
    })

    return parseQq101MayhemDetails(response.data, championId)
  }

  async getTierList(query: Qq101RiftQuery, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getTierList(query, options), {
      signal: options.signal
    })

    return parseQq101TierList(response.data, query.patch)
  }

  async getClassicTierList(position: Qq101ClassicPosition, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getClassicTierList(position, options), {
      signal: options.signal
    })

    return parseQq101ClassicTierList(response.data, position)
  }

  async getTrend(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getTrend(query, championId, options), {
      signal: options.signal
    })

    return parseQq101Trend(response.data, championId)
  }

  async getMatchups(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(
      () => this._http.getMatchups(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101Matchups(response.data, championId)
  }

  async getSynergies(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(
      () => this._http.getSynergies(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101Synergies(response.data, championId)
  }

  async getSummonerSpells(
    query: Qq101RiftQuery,
    championId: number,
    options: Qq101RequestOptions = {}
  ) {
    const response = await this._queue.add(
      () => this._http.getSummonerSpells(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101SummonerSpells(response.data, championId)
  }

  async getSkillOrder(
    query: Qq101RiftQuery,
    championId: number,
    options: Qq101RequestOptions = {}
  ) {
    const response = await this._queue.add(
      () => this._http.getSkillOrder(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101SkillOrder(response.data, championId)
  }

  async getTierStats(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(
      () => this._http.getTierStats(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101TierStats(response.data, championId)
  }

  async getBuild(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getBuild(query, championId, options), {
      signal: options.signal
    })

    return parseQq101Build(response.data, championId)
  }

  async getRunes(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getRunes(query, championId, options), {
      signal: options.signal
    })

    return parseQq101Runes(response.data, championId)
  }

  async getPositions(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(
      () => this._http.getPositions(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101Positions(response.data, championId)
  }

  async getDurations(query: Qq101RiftQuery, championId: number, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(
      () => this._http.getDurations(query, championId, options),
      { signal: options.signal }
    )

    return parseQq101Durations(response.data, championId)
  }

  async getMayhemChampions(date: string, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getMayhemChampions(date, options), {
      signal: options.signal
    })

    return parseQq101MayhemChampions(response.data, date)
  }

  async getAramChampions(date: string, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getAramChampions(date, options), {
      signal: options.signal
    })

    return parseQq101AramChampions(response.data, date)
  }

  async getMayhemAugments(options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(() => this._http.getMayhemAugments(options), {
      signal: options.signal
    })

    return parseQq101MayhemAugments(response.data)
  }

  async getMayhemPairSynergies(query: Qq101PairQuery, options: Qq101RequestOptions = {}) {
    const response = await this._queue.add(
      () => this._http.getMayhemPairSynergies(query, options),
      { signal: options.signal }
    )

    return parseQq101MayhemPairSynergies(response.data)
  }
}
