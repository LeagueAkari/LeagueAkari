import { LootHttpApi } from '@shared/http-api-axios-helper/league-client/loot'
import type { Loot, PlayerLootMap } from '@shared/types/league-client/loot'
import axios from 'axios'
import { expect, it } from 'vitest'

import { championShards, disenchant, planDisenchant } from './disenchant'

function shard(id: number, extra: Partial<Loot> = {}) {
  const lootId = `CHAMPION_RENTAL_${id}`
  return {
    lootId,
    lootName: lootId,
    storeItemId: id,
    type: 'CHAMPION_RENTAL',
    count: 1,
    tags: '',
    itemStatus: 'NONE',
    disenchantRecipeName: 'CHAMPION_RENTAL_disenchant',
    disenchantLootName: 'CURRENCY_champion',
    disenchantValue: 270,
    ...extra
  } as Loot
}

function client(failAt = 0) {
  const batches: unknown[][] = []
  const api = new LootHttpApi(
    axios.create({
      adapter: async (config) => {
        if (config.url === '/lol-loot/v1/mass-disenchant/configuration') {
          return {
            config,
            status: 200,
            statusText: 'OK',
            headers: {},
            data: { enabled: true, maxLootItemsSizeMassCraft: 2 }
          }
        }

        expect(config.method).toBe('post')
        expect(config.url).toBe('/lol-loot/v1/craft/mass')
        batches.push(JSON.parse(config.data))
        if (batches.length === failAt) {
          throw new Error('Craft failed')
        }

        return { config, status: 200, statusText: 'OK', headers: {}, data: {} }
      }
    })
  )

  return { api, batches }
}

it('only offers champion shards, including champions the player has not unlocked', async () => {
  const loot: PlayerLootMap = {
    unowned: shard(40, { count: 3 }),
    owned: shard(51, { itemStatus: 'OWNED', disenchantValue: 90 }),
    skipped: shard(5),
    permanent: shard(7, { type: 'CHAMPION' }),
    skin: shard(8, { type: 'SKIN_RENTAL' }),
    ward: shard(9, { type: 'WARDSKIN_RENTAL' }),
    icon: shard(10, { type: 'SUMMONERICON' }),
    locked: shard(11, { disenchantRecipeName: '' }),
    empty: shard(12, { count: 0 }),
    restricted: shard(13, { tags: 'Mage,nodisenchant' })
  }
  const shards = championShards(loot)
  expect(shards.map((s) => s.championId)).toEqual([40, 51, 5])

  const plan = planDisenchant(shards.map((item, i) => ({ ...item, selected: [2, 1, 0][i] })))
  expect(plan).toMatchObject({ count: 3, essence: 630 })
  const { api, batches } = client()
  await disenchant(api, plan, new AbortController().signal)
  expect(batches).toEqual([
    [
      { recipeName: 'CHAMPION_RENTAL_disenchant', lootNames: ['CHAMPION_RENTAL_40'], repeat: 2 },
      { recipeName: 'CHAMPION_RENTAL_disenchant', lootNames: ['CHAMPION_RENTAL_51'], repeat: 1 }
    ]
  ])
})

it('uses the client batch limit and stops at the first failed batch', async () => {
  const shards = championShards(Object.fromEntries([1, 2, 3, 4, 5].map((id) => [id, shard(id)])))
  const plan = planDisenchant(shards.map((item) => ({ ...item, selected: item.count })))
  const { api, batches } = client(2)

  await expect(disenchant(api, plan, new AbortController().signal)).rejects.toThrow('Craft failed')
  expect(batches.map((batch) => batch.length)).toEqual([2, 2])
})
