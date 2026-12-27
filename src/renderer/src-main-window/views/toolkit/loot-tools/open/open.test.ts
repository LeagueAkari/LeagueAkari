import { LootHttpApi } from '@shared/http-api-axios-helper/league-client/loot'
import axios from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { LootCatalog } from './catalog'
import { type OpenOptions, openLoot, planOpening } from './open'

function stack(lootId: string, count: number) {
  return {
    lootId,
    count,
    type: lootId.startsWith('CHEST_') ? 'CHEST' : 'MATERIAL',
    tilePath: '',
    localizedName: '',
    itemDesc: ''
  }
}

function drop(lootId: string, deltaCount = 1) {
  return { playerLoot: stack(lootId, 999), deltaCount }
}

function createLoot() {
  const controller = new AbortController()
  const submit = vi.fn(async (_recipe: string, _ingredients: string[], _repeat: number) => ({
    added: [] as ReturnType<typeof drop>[],
    redeemed: [] as ReturnType<typeof drop>[]
  }))
  const recipes = vi.fn((id: string) => {
    const ingredients = [
      'CHEST_generic',
      'CHEST_day_one',
      'CHEST_champion_mastery',
      'CHEST_event_key'
    ].includes(id)
      ? [id, 'MATERIAL_key']
      : [id]
    return [
      {
        recipeName: 'open_' + id,
        type: 'OPEN',
        singleOpen: false,
        slots: ingredients.map((ingredient, slotNumber) => ({
          slotNumber,
          quantity: 1,
          lootIds: [ingredient]
        }))
      }
    ]
  })

  const api = new LootHttpApi(
    axios.create({
      adapter: async (config) => {
        const url = new URL(config.url!, 'https://localhost')
        const data =
          config.method === 'get'
            ? recipes(url.pathname.split('/').at(-1)!)
            : await submit(
                url.pathname.split('/').at(-2)!,
                JSON.parse(config.data),
                Number(url.searchParams.get('repeat'))
              )

        return { data, status: 200, statusText: 'OK', headers: {}, config }
      }
    })
  )

  const catalog = new LootCatalog(api)
  const read = (stock: Record<string, number>) =>
    catalog.read(
      Object.entries(stock).map(([id, count]) => stack(id, count)),
      controller.signal
    )
  const run = async (
    stock: Record<string, number>,
    options: OpenOptions = { mode: 'selected', quantities: new Map() }
  ) => openLoot(catalog, await read(stock), options, controller.signal, vi.fn())

  return { run, read, submit, recipes, controller }
}

describe('loot opening', () => {
  it('selects all supported loot by default and allocates whole keys only once', async () => {
    const { read, recipes } = createLoot()
    const inventory = await read({
      CHEST_199: 1,
      CHEST_132: 4,
      CHEST_128: 1,
      CHEST_723: 3,
      CHEST_206: 1,
      CHEST_event_key: 3,
      CHEST_day_one: 1,
      CHEST_champion_mastery: 2,
      MATERIAL_key: 2,
      MATERIAL_key_fragment: 3
    })
    expect(recipes).toHaveBeenCalledTimes(8)
    const plan = planOpening(inventory, { mode: 'selected', quantities: new Map() })
    expect(plan.total).toBe(12)
    expect(plan.items.filter((item) => item.needsKey).map((item) => [item.id, item.count])).toEqual(
      [
        ['CHEST_day_one', 1],
        ['CHEST_champion_mastery', 1]
      ]
    )
    const limited = planOpening(inventory, {
      mode: 'selected',
      quantities: new Map([
        ['CHEST_champion_mastery', 0],
        ['CHEST_206', 0]
      ])
    })
    expect(limited.items.map((item) => [item.id, item.count])).toEqual([
      ['CHEST_128', 1],
      ['CHEST_199', 1],
      ['CHEST_132', 4],
      ['CHEST_day_one', 1],
      ['CHEST_723', 3],
      ['CHEST_event_key', 1]
    ])
  })

  it('opens a partial stack without consuming unchecked items', async () => {
    const { run, submit } = createLoot()
    const result = await run(
      { CHEST_723: 3, CHEST_generic: 2, CHEST_128: 1 },
      {
        mode: 'selected',
        quantities: new Map([
          ['CHEST_generic', 0],
          ['CHEST_128', 0],
          ['CHEST_723', 2]
        ])
      }
    )

    expect(result).toMatchObject({ status: 'completed', opened: 2 })
    expect(submit.mock.calls).toEqual([['open_CHEST_723', ['CHEST_723'], 2]])
  })

  it('reserves keys only for selected quantities and respects the current stock', async () => {
    const { run, submit } = createLoot()
    const stock = {
      CHEST_132: 8,
      CHEST_128: 1,
      CHEST_generic: 10,
      CHEST_day_one: 4,
      MATERIAL_key: 3
    }
    const result = await run(stock, {
      mode: 'selected',
      quantities: new Map([
        ['CHEST_128', 0],
        ['CHEST_day_one', 1],
        ['CHEST_132', 9]
      ])
    })

    expect(result).toMatchObject({ opened: 11 })
    expect(submit.mock.calls).toEqual([
      ['open_CHEST_132', ['CHEST_132'], 8],
      ['open_CHEST_day_one', ['CHEST_day_one', 'MATERIAL_key'], 1],
      ['open_CHEST_generic', ['CHEST_generic', 'MATERIAL_key'], 2]
    ])
  })

  it('opens new categories in bulk until nothing is left to open', async () => {
    const { run, submit, recipes } = createLoot()
    submit.mockResolvedValueOnce({
      added: [drop('CHEST_event', 13), drop('CHEST_128')],
      redeemed: [drop('CHEST_199')]
    })
    const result = await run({ CHEST_128: 1 }, { mode: 'all' })

    expect(result).toMatchObject({ opened: 15 })
    expect(recipes).toHaveBeenCalledTimes(2)
    expect(submit.mock.calls.map(([, ids, count]) => [ids[0], count])).toEqual([
      ['CHEST_128', 1],
      ['CHEST_128', 1],
      ['CHEST_event', 10],
      ['CHEST_event', 3]
    ])
  })

  it('batches by recipe and leaves new items alone by default', async () => {
    const { run, submit, recipes } = createLoot()
    submit.mockResolvedValueOnce({
      added: [drop('CHEST_199')],
      redeemed: []
    })

    const result = await run({ CHEST_128: 12 })

    expect(recipes).toHaveBeenCalledTimes(1)
    expect(submit.mock.calls).toEqual([
      ['open_CHEST_128', ['CHEST_128'], 10],
      ['open_CHEST_128', ['CHEST_128'], 2]
    ])
    expect(result).toMatchObject({
      status: 'completed',
      opened: 12
    })
  })

  it('follows only eligible added drops and stops when the keys run out', async () => {
    const { run, submit, recipes } = createLoot()
    const [locked] = recipes('CHEST_day_one')
    locked.slots[1].lootIds = []
    recipes.mockReturnValueOnce([locked])
    submit.mockResolvedValueOnce({
      added: [drop('CHEST_generic', 2), drop('MATERIAL_key'), drop('CHEST_723')],
      redeemed: [drop('CHEST_199')]
    })
    submit.mockResolvedValueOnce({ added: [drop('CHEST_132')], redeemed: [] })
    // 新掉落的钥匙也能开启原有的宝箱，仍按原先的宝箱顺序分配。
    const result = await run({ CHEST_day_one: 1, CHEST_128: 1 }, { mode: 'all' })

    expect(submit.mock.calls).toEqual([
      ['open_CHEST_128', ['CHEST_128'], 1],
      ['open_CHEST_day_one', ['CHEST_day_one', 'MATERIAL_key'], 1],
      ['open_CHEST_723', ['CHEST_723'], 1],
      ['open_CHEST_132', ['CHEST_132'], 1]
    ])
    expect(result).toMatchObject({ status: 'completed', opened: 4 })
  })

  it('skips ambiguous recipes, crafting, and unexpected costs but continues opening eligible items', async () => {
    const { run, recipes, submit } = createLoot()
    const [forge] = recipes('CHEST_130')
    const [choice] = recipes('CHEST_choice')
    const [paid] = recipes('CHEST_paid')
    const [pair] = recipes('CHEST_pair')
    const normal = recipes('CHEST_724')
    const [newChoice] = recipes('CHEST_new_choice')
    recipes
      .mockReturnValueOnce([{ ...forge, type: 'FORGE' }])
      .mockReturnValueOnce([choice, { ...choice, recipeName: 'alternative' }])
      .mockReturnValueOnce([
        {
          ...paid,
          slots: [...paid.slots, { slotNumber: 1, quantity: 1, lootIds: ['CURRENCY_champion'] }]
        }
      ])
      .mockReturnValueOnce([{ ...pair, slots: [{ ...pair.slots[0], quantity: 2 }] }])
      .mockReturnValueOnce(normal)
      .mockReturnValueOnce([newChoice, { ...newChoice, recipeName: 'alternative' }])

    submit.mockResolvedValueOnce({
      added: [drop('CHEST_new_choice'), drop('CHEST_723')],
      redeemed: []
    })
    submit.mockResolvedValueOnce({ added: [drop('CHEST_199')], redeemed: [] })
    const result = await run(
      { CHEST_130: 2, CHEST_choice: 1, CHEST_paid: 1, CHEST_pair: 2, CHEST_724: 3 },
      { mode: 'all' }
    )
    expect(result).toMatchObject({ status: 'completed', opened: 5 })
    expect(submit.mock.calls).toEqual([
      ['open_CHEST_724', ['CHEST_724'], 3],
      ['open_CHEST_723', ['CHEST_723'], 1],
      ['open_CHEST_199', ['CHEST_199'], 1]
    ])
  })

  it('respects single opens and stops on the first failed batch without retrying', async () => {
    const { run, recipes, submit } = createLoot()
    recipes.mockReturnValue([{ ...recipes('CHEST_128')[0], singleOpen: true }])
    submit.mockResolvedValueOnce({ added: [drop('CHAMPION_RENTAL_5')], redeemed: [] })
    submit.mockRejectedValueOnce(new Error('craft failed'))

    const result = await run({ CHEST_128: 3 })
    expect(result).toMatchObject({
      status: 'failed',
      opened: 1
    })
    expect(submit.mock.calls.map(([, , count]) => count)).toEqual([1, 1])
  })

  it('keeps the result of the in-flight batch when stopped', async () => {
    const { run, submit, controller } = createLoot()
    submit.mockImplementationOnce(async () => {
      controller.abort()
      return { added: [drop('CHEST_132')], redeemed: [] }
    })

    const result = await run({ CHEST_128: 11 }, { mode: 'all' })
    expect(result).toMatchObject({
      status: 'stopped',
      opened: 10
    })
    expect(submit).toHaveBeenCalledTimes(1)
  })
})
