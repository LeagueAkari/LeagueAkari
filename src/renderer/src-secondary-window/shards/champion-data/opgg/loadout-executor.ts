import { i18next } from '@renderer-shared/i18n'
import type {
  OpggChampionDataSnapshot,
  OpggItemSetGroup,
  OpggStandardDetails
} from '@shared/types/champion-data/opgg'
import { toRaw } from 'vue'

import type { LoadoutExecutor } from '../loadout-executor'
import type { OpggApplySelection, OpggRendererContext } from './context'

export class OpggLoadoutExecutor {
  constructor(
    private readonly _context: OpggRendererContext,
    private readonly _commands: LoadoutExecutor
  ) {}

  async apply(request: OpggApplySelection) {
    const { state, leagueClient } = this._context
    const current = state.snapshot
    const page = current.pages[request.pageId]

    if (
      !this._context.canRequest ||
      !page ||
      page.status !== 'ready' ||
      page.stale ||
      !page.champion ||
      !page.query.championId
    ) {
      throw new Error('OP.GG champion data is not ready')
    }

    const snapshot = {
      ...current,
      query: { ...page.query },
      version: page.version,
      champion: structuredClone(toRaw(page.champion))
    }

    if (!leagueClient.isConnected) {
      throw new Error('League Client is disconnected')
    }

    const details = snapshot.champion

    if (details.kind === 'aram_mayhem') {
      throw new Error('This mode does not provide loadout recommendations')
    }

    if (request.kind === 'runes') {
      if (details.kind === 'arena') {
        throw new Error('Arena does not provide rune pages')
      }

      const runes = details.runes.find((item) => item.recommendationId === request.recommendationId)

      if (!runes) {
        throw new Error('Rune recommendation does not exist')
      }

      await this._applyRunes(snapshot, runes)
    } else if (request.kind === 'spells') {
      if (details.kind === 'arena') {
        throw new Error('Arena does not provide summoner spell recommendations')
      }

      const spells = details.summonerSpells.find(
        (item) => item.recommendationId === request.recommendationId
      )

      if (!spells) {
        throw new Error('Summoner spell recommendation does not exist')
      }

      await this._applySpells(spells.spellIds)
    } else {
      if (!details.itemSet || request.recommendationId !== details.itemSet.recommendationId) {
        throw new Error('Item set recommendation does not exist')
      }

      await this._applyItems(snapshot, details.itemSet.groups)
    }
  }

  private _t(key: string, values: Record<string, unknown> = {}) {
    return i18next.t(`opgg.${key}`, { ns: 'renderer', ...values })
  }

  private _name(snapshot: OpggChampionDataSnapshot, includeMode = false) {
    const query = snapshot.query
    let name = `[${i18next.t('appName', { ns: 'common' })}] ${this._context.leagueClient.gameData.championName(query.championId!)}`

    if (includeMode) {
      name += ` - ${this._t(`filters.modes.${query.mode}`)}`
    }

    if (query.mode === 'ranked' || query.mode === 'flex') {
      name += ` - ${this._t(`filters.positions.${query.position}`)}`
    }

    return name
  }

  private async _applyRunes(
    snapshot: OpggChampionDataSnapshot,
    runes: OpggStandardDetails['runes'][number]
  ) {
    const name = this._name(snapshot)
    const created = await this._commands.setRunes(
      {
        primaryStyleId: runes.primaryStyleId,
        subStyleId: runes.secondaryStyleId,
        selectedPerkIds: [...runes.primaryRuneIds, ...runes.secondaryRuneIds, ...runes.statShardIds]
      },
      name
    )
    await this._commands.sendChat(
      this._t('view.runesSet', {
        name,
        action: this._t(created ? 'view.create' : 'view.replace')
      })
    )
  }

  private async _applySpells([first, second]: [number, number]) {
    const { spell1Id, spell2Id } = await this._commands.setSummonerSpells({
      spell1Id: first,
      spell2Id: second
    })
    const spells = this._context.leagueClient.gameData.summonerSpells

    await this._commands.sendChat(
      this._t('view.spellsSet', {
        spell1: spells[spell1Id]?.name ?? spell1Id,
        spell2: spells[spell2Id]?.name ?? spell2Id
      })
    )
  }

  private _applyItems(snapshot: OpggChampionDataSnapshot, groups: OpggItemSetGroup[]) {
    const { query, version } = snapshot
    const keys = {
      starter: 'starterItem',
      boots: 'bootsDesc',
      prism: 'prismItemsDesc',
      core: 'coreItem',
      last: 'itemsDesc'
    }

    return this._commands.setItemSet({
      uid: `akari1-${query.championId}-${query.mode}-${query.region}-${query.tier}-${query.position}-${version ?? '_'}`,
      title: this._name(snapshot, true),
      groups: groups.map((group) => ({
        title: this._t(`champion.${keys[group.kind]}`, {
          index: group.index,
          pickRate: group.pickRate == null ? '-' : (group.pickRate * 100).toFixed(2)
        }),
        itemIds: group.items
      }))
    })
  }
}
