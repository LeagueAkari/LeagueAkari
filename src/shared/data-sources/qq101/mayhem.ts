import * as hex from '@shared/data-adapter/qq101/mayhem'
import { payload } from '@shared/data-adapter/qq101/protocol'
import type { Qq101HttpApiAxiosHelper } from '@shared/http-api-axios-helper/qq101'
import type { Qq101HexPayloads } from '@shared/types/qq101'
import type PQueue from 'p-queue'

const sort = { sort_metric: 1, sort_order: 2 }
const rarityIds = { all: 0, kSilver: 1, kGold: 2, kPrismatic: 3 }
const itemTypes = { all: 0, boots: 1, finished: 2 }

function equipmentChoices(value: string) {
  return hex
    .combinations(value)
    .filter((row) => row.games >= 300 && row.pickRate >= 0.015)
    .sort((a, b) => b.winRate - a.winRate || b.pickRate - a.pickRate)
    .slice(0, 10)
}

export class MayhemDataSource {
  constructor(
    private readonly _http: Qq101HttpApiAxiosHelper,
    private readonly _queue: PQueue
  ) {}

  private async _get<K extends keyof Qq101HexPayloads>(
    endpoint: K,
    patch: string,
    params: Record<string, string | number>,
    signal: AbortSignal
  ) {
    const response = await this._queue.add(
      () => this._http.getHex(endpoint, patch, params, { signal }),
      { signal }
    )

    return payload<K>(response.data)
  }

  async champions(patch: string, signal: AbortSignal) {
    const response = await this._get('hex_station_hero_rank', patch, sort, signal)

    return hex.championRanks(response?.datadetails ?? '')
  }

  async augments(patch: string, signal: AbortSignal, rarity: hex.MayhemRarity) {
    const response = await this._get(
      'hex_station_augment_rank',
      patch,
      { rarity: rarityIds[rarity], ...sort },
      signal
    )

    return hex.augmentRanks(response?.datadetails ?? '')
  }

  async items(patch: string, signal: AbortSignal, type: hex.MayhemItemType) {
    const response = await this._get(
      'hex_station_equip_rank',
      patch,
      { item_type: itemTypes[type], ...sort },
      signal
    )

    return hex.itemRanks(response?.datadetails ?? '')
  }

  async summary(kind: hex.MayhemKind, patch: string, id: number, signal: AbortSignal) {
    if (kind === 'champion') {
      const response = await this._get(
        'hex_station_hero_overview',
        patch,
        { championid: id },
        signal
      )

      return hex.championSummary(response?.datadetails ?? '')
    }

    if (kind === 'augment') {
      const response = await this._get(
        'hex_station_augment_overview',
        patch,
        { augmentid: id },
        signal
      )

      return hex.augmentSummary(response?.datadetails ?? '')
    }

    const response = await this._get('hex_station_equip_overview', patch, { itemid: id }, signal)

    return hex.itemSummary(response?.datadetails ?? '')
  }

  async heroAugments(
    patch: string,
    id: number,
    signal: AbortSignal,
    stage: number | 'all' = 'all'
  ) {
    const response = await this._get(
      'hex_hero_augment_performance',
      patch,
      {
        championid: id,
        city_id: 255,
        stage: stage === 'all' ? 255 : stage,
        rarity: 255,
        gain_filter: 255,
        ...sort
      },
      signal
    )

    return hex.heroAugments(response?.data_details ?? '')
  }

  async heroItems(patch: string, id: number, signal: AbortSignal) {
    const params = { championid: id, augmentid: 255, ...sort }

    const [all, boots] = await Promise.all([
      this._get(
        'hex_station_hero_equip_perf',
        patch,
        { ...params, item_type: 0, hide_low_sample: 1 },
        signal
      ),
      this._get(
        'hex_station_hero_equip_perf',
        patch,
        { ...params, item_type: 1, hide_low_sample: 0 },
        signal
      )
    ])

    const bootIds = new Set(hex.heroItems(boots?.datadetails ?? '').map((item) => item.itemId))

    return hex.heroItems(all?.datadetails ?? '').filter((row) => !bootIds.has(row.itemId))
  }

  async combos(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_station_hero_shoes_core',
      patch,
      { championid: id },
      signal
    )

    return {
      boots: equipmentChoices(response?.shoes_details ?? ''),
      core: equipmentChoices(response?.triple_details ?? '')
    }
  }

  async relations(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get('hex_station_hero_relation', patch, { championid: id }, signal)

    return {
      allies: hex.partners(response?.ally_details ?? ''),
      counters: hex.partners(response?.counter_details ?? ''),
      countered: hex.partners(response?.countered_details ?? '')
    }
  }

  async spells(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_station_hero_summoner_skill',
      patch,
      { championid: id },
      signal
    )

    return hex
      .combinations(response?.datadetails ?? '')
      .filter((row) => row.pickRate >= 0.01)
      .slice(0, 6)
  }

  async weapons(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_hero_weapon_of_destiny',
      patch,
      { championid: id },
      signal
    )

    return hex.weapons(response?.data_details ?? '').filter((row) => row.pickRate >= 0.015)
  }

  async augmentHeroes(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_station_augment_hero_perf',
      patch,
      { augmentid: id, gain_filter: 0, ...sort },
      signal
    )

    return hex.augmentHeroes(response?.datadetails ?? '')
  }

  async timing(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_station_augment_pick_timing',
      patch,
      { augmentid: id },
      signal
    )

    return hex.timing(response?.datadetails ?? '')
  }

  async relatives(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_augments_relative',
      patch,
      { augmentid: id, championid: 'all', relation_type: 255, ...sort },
      signal
    )

    return hex.relatives(response?.data_details ?? '').filter((row) => row.games > 300)
  }

  async confront(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_station_augment_confront',
      patch,
      { augmentid: id, sort_metric: 1, sort_order: 1 },
      signal
    )

    return hex.confront(response?.datadetails ?? '').filter((row) => row.games >= 300)
  }

  async itemHeroes(patch: string, id: number, signal: AbortSignal) {
    const response = await this._get(
      'hex_station_equip_hero_rank',
      patch,
      { itemid: id, ...sort },
      signal
    )

    return hex.itemHeroes(response?.datadetails ?? '').filter((row) => row.pickRate >= 0.015)
  }
}
