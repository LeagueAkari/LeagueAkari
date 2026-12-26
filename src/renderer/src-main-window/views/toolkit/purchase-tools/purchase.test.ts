import { StoreHttpApi } from '@shared/http-api-axios-helper/league-client/store'
import axios, { AxiosError } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { createShoppingList, planPurchases } from './plan'
import { executePurchases, loadOffers } from './purchase'

async function createShop() {
  const controller = new AbortController()
  const requests: string[] = []
  const onPurchased = vi.fn()
  const submit = vi.fn(async (_order: unknown): Promise<unknown> => ({}))

  const http = axios.create({
    adapter: async (config) => {
      requests.push(config.method + ' ' + config.url)

      const respond = (data: unknown) => ({
        data,
        status: 200,
        statusText: 'OK',
        headers: {},
        config
      })

      switch (config.url) {
        case '/lol-inventory/v2/inventory/CHAMPION':
          return respond([{ itemId: 4, owned: true }])
        case '/lol-champions/v1/inventories/12/champions-minimal':
          return respond(
            [1, 2, 3, 4, 5, 6].map((id) => ({
              id,
              freeToPlay: false,
              ownership: { loyaltyReward: false, xboxGPReward: id === 5, rental: { rented: false } }
            }))
          )
        case '/lol-store/v1/catalog':
          return respond(
            [1, 2, 3, 4, 5, 6].map((itemId) => ({
              itemId,
              inventoryType: 'CHAMPION',
              subInventoryType: null,
              prices: [
                { currency: 'RP', cost: 1000 },
                ...(itemId === 6 ? [] : [{ currency: 'IP', cost: itemId === 2 ? 450 : 225 }])
              ],
              localizations: { en_US: { name: String(itemId) } }
            }))
          )
        case '/lol-purchase-widget/v2/purchaseItems':
          return respond(await submit(JSON.parse(config.data)))
        default:
          throw new Error('Unexpected LCU request')
      }
    }
  })

  const store = new StoreHttpApi(http)
  const offers = await loadOffers(store, 12, controller.signal)
  requests.length = 0

  const list = { ...createShoppingList(), championIds: [1, 2, 3] }

  const review = (balance = 1000) => planPurchases(offers, balance, list)

  const execute = (order = review()) =>
    executePurchases(store, order, controller.signal, () => {}, onPurchased)

  return { offers, list, review, execute, requests, submit, onPurchased, controller }
}

describe('champion purchase', () => {
  it('plans locally in priority order within the starting balance and budget', async () => {
    const { list, review, requests } = await createShop()
    list.budget = 700

    const limitedByBalance = review(450)
    expect(limitedByBalance.items.map((item) => item.id)).toEqual([1])
    expect(limitedByBalance).toMatchObject({
      selectionTotal: 900,
      total: 225,
      shortfall: 'balance',
      overLimitIds: new Set([2, 3])
    })

    const limitedByBudget = review()
    expect(limitedByBudget.items.map((item) => item.id)).toEqual([1, 2])
    expect(limitedByBudget).toMatchObject({
      total: 675,
      shortfall: 'budget',
      overLimitIds: new Set([3])
    })

    list.budget = 0
    expect(review()).toMatchObject({ items: [], total: 0, shortfall: 'budget' })
    expect(review(0)).toMatchObject({ items: [], total: 0, shortfall: 'balance' })

    list.budget = 900
    expect(review(900)).toMatchObject({ shortfall: undefined, overLimitIds: new Set() })
    expect(requests).toEqual([])
  })

  it('maximizes count before preferring earlier champions, even when the first is affordable', async () => {
    const { offers, list, review, execute, onPurchased } = await createShop()
    offers.get(2)!.price = 675
    list.championIds = [2, 4, 3, 5, 1, 3]
    list.budget = 675

    expect(review().items.map(({ id }) => id)).toEqual([2])
    list.strategy = 'max-count'

    const order = review()
    expect(order.items.map(({ id }) => id)).toEqual([3, 1])
    expect(order).toMatchObject({
      total: 450,
      selectionTotal: 1125,
      shortfall: 'budget',
      overLimitIds: new Set([2])
    })

    list.budget = 900
    expect(review().items.map(({ id }) => id)).toEqual([2, 3])
    expect(review().total).toBe(900)
    expect(list.championIds).toEqual([2, 4, 3, 5, 1, 3])

    await execute(order)
    expect(onPurchased.mock.calls.map(([champion]) => champion.id)).toEqual([3, 1])
  })

  it('can skip unaffordable entries anywhere while keeping the earliest feasible subsequence', async () => {
    const { list, review } = await createShop()
    list.championIds = [2, 3, 5, 1]
    list.skipFree = false
    list.strategy = 'max-count'

    expect(review(0).items).toEqual([])
    expect(review(225).items.map(({ id }) => id)).toEqual([3])

    list.championIds = [3, 2, 5, 1]
    expect(review(675)).toMatchObject({
      items: [{ id: 3 }, { id: 5 }, { id: 1 }],
      shortfall: 'balance',
      overLimitIds: new Set([2])
    })
    expect(review(2147483647).items.map(({ id }) => id)).toEqual([3, 2, 5, 1])
  })

  it('marks every remaining price over the limit in the current order, excluding skipped entries', async () => {
    const { list, review } = await createShop()
    list.championIds = [2, 4, 1, 5, 3, 1]
    list.budget = 300

    expect(review()).toMatchObject({
      selectionTotal: 900,
      total: 0,
      overLimitIds: new Set([2, 1, 3])
    })

    list.championIds = [1, 4, 2, 5, 3]
    expect(review()).toMatchObject({
      selectionTotal: 900,
      total: 225,
      overLimitIds: new Set([2, 3])
    })

    list.skipFree = false
    expect(review()).toMatchObject({ selectionTotal: 1125, overLimitIds: new Set([2, 5, 3]) })
  })

  it('leaves unknown, owned, free and RP-only champions out of the order without editing the preset', async () => {
    const { list, review } = await createShop()
    list.championIds = [4, 999, 5, 6]

    expect(review().items).toEqual([])
    expect(review(0).shortfall).toBeUndefined()

    list.skipFree = false
    expect(review().items.map((item) => item.id)).toEqual([5])
    expect(list.championIds).toEqual([4, 999, 5, 6])
  })

  it('submits only the confirmed IP orders serially and accepts success without polling', async () => {
    const { offers, list, review, execute, requests, submit, onPurchased } = await createShop()

    list.championIds = [2, 1, 2, 3]
    const order = review(675)

    offers.get(2)!.price = 900
    list.championIds = [3]

    const first = Promise.withResolvers<unknown>()
    submit.mockReturnValueOnce(first.promise)

    const result = execute(order)
    await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(onPurchased).not.toHaveBeenCalled()

    first.resolve({ useRMSConfirmation: true, transactions: [] })
    expect(await result).toBe('completed')
    expect(requests).toEqual(Array(2).fill('post /lol-purchase-widget/v2/purchaseItems'))
    expect(submit.mock.calls.map(([body]) => body)).toEqual(
      [
        [2, 450],
        [1, 225]
      ].map(([itemId, price]) => ({
        items: [
          {
            itemKey: { inventoryType: 'CHAMPION', itemId, subInventoryType: '' },
            purchaseCurrencyInfo: { currencyType: 'IP', price, purchasable: true },
            source: 'collections',
            quantity: 1
          }
        ]
      }))
    )
    expect(onPurchased.mock.calls.map(([champion]) => champion.id)).toEqual([2, 1])
  })

  it.each([400, 503, undefined])(
    'stops on the first request failure (%s) without retrying',
    async (status) => {
      const { execute, submit, requests, onPurchased } = await createShop()

      const error = status
        ? new AxiosError('Request failed', undefined, undefined, undefined, {
            status,
            data: {},
            statusText: 'Error',
            headers: {},
            config: { headers: new axios.AxiosHeaders() }
          })
        : new Error('Lost response')
      submit.mockResolvedValueOnce({}).mockRejectedValueOnce(error)

      expect(await execute()).toBe('failed')
      expect(onPurchased).toHaveBeenCalledTimes(1)
      expect(requests).toHaveLength(2)
    }
  )

  it('finishes an in-flight request after Stop and skips all subsequent orders', async () => {
    const { execute, submit, controller, requests, onPurchased } = await createShop()

    submit.mockImplementationOnce(async () => {
      controller.abort()
      return {}
    })

    expect(await execute()).toBe('stopped')
    expect(onPurchased).toHaveBeenCalledTimes(1)
    expect(requests).toHaveLength(1)
  })
})
