import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type { SummonerInfo } from '@shared/types/league-client/summoner'
import { RadixEventEmitter } from '@shared/utils/event-emitter'
import { createPinia, setActivePinia } from 'pinia'
import { expect, it, onTestFinished, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'

import { watchBlueEssenceUpdate } from './blue-essence-watcher'
import { useSelfHostedLcuDataStore } from './store'

const useInstance = vi.hoisted(() => vi.fn())

vi.mock('@renderer-shared/shards', () => ({ useInstance }))
vi.mock('@renderer-shared/shards/league-client', () => ({ LeagueClientRenderer: class {} }))
vi.mock('@renderer-shared/shards/logger', () => ({ LoggerRenderer: class {} }))

const wallet = '/lol-inventory/v1/wallet'

function balance(value: number) {
  return { data: { lol_blue_essence: value } }
}

function setup() {
  setActivePinia(createPinia())

  const client = useLeagueClientStore()
  const store = useSelfHostedLcuDataStore()

  const events = new RadixEventEmitter()
  const getBlueEssence = vi.fn<() => Promise<ReturnType<typeof balance>>>()

  useInstance.mockReturnValue({
    api: { store: { getBlueEssence } },
    onLcuEventVue: events.on.bind(events),
    error: vi.fn()
  })

  const scope = effectScope()
  scope.run(watchBlueEssenceUpdate)
  onTestFinished(() => scope.stop())

  client.summoner.me = { summonerId: 1 } as SummonerInfo

  return { client, store, events, getBlueEssence }
}

it('keeps a newer zero balance when the initial request returns late and reloads partial events', async () => {
  const { client, store, events, getBlueEssence } = setup()
  const initial = Promise.withResolvers<ReturnType<typeof balance>>()
  getBlueEssence.mockReturnValueOnce(initial.promise).mockResolvedValueOnce(balance(225))

  client.connectionState = 'connected'
  await nextTick()
  events.emit(wallet, { eventType: 'Update', ...balance(0) })

  initial.resolve(balance(900))
  await initial.promise
  expect(store.blueEssence).toBe(0)

  events.emit(wallet, { eventType: 'Update', data: {} })
  await vi.waitFor(() => expect(store.blueEssence).toBe(225))

  events.emit(wallet, { eventType: 'Delete', data: null })
  expect(store.blueEssence).toBeNull()
  expect(store.blueEssenceStale).toBe(true)
})

it('refreshes only on login and ignores late responses and wallet events after logout', async () => {
  const { client, store, events, getBlueEssence } = setup()
  const initial = Promise.withResolvers<ReturnType<typeof balance>>()
  getBlueEssence.mockReturnValueOnce(initial.promise).mockResolvedValueOnce(balance(450))

  client.connectionState = 'connected'
  await nextTick()
  client.summoner.me = { summonerId: 1, summonerLevel: 42 } as SummonerInfo
  await nextTick()
  expect(getBlueEssence).toHaveBeenCalledTimes(1)

  client.summoner.me = null
  await nextTick()
  events.emit(wallet, { eventType: 'Update', ...balance(900) })
  expect(store.blueEssence).toBeNull()

  client.summoner.me = { summonerId: 2 } as SummonerInfo
  await nextTick()

  initial.resolve(balance(900))
  await initial.promise
  expect(store.blueEssence).toBe(450)

  const uri = wallet + '/lol_blue_essence'
  events.emit(uri, { eventType: 'Update', ...balance(225) })
  expect(store.blueEssence).toBe(225)

  client.connectionState = 'disconnected'
  await nextTick()
  events.emit(uri, { eventType: 'Update', ...balance(900) })
  expect(store.blueEssence).toBeNull()
})
