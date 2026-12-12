import {
  AKARI_HEADER_SGP_SERVER_ID,
  AKARI_HEADER_TOKEN_TYPE
} from '@shared/http-api-axios-helper/sgp/patterns'
import axios from 'axios'
import * as rax from 'retry-axios'
import { expect, it, vi } from 'vitest'

import type { AkariProtocolDomainHandler } from '../akari-protocol/context'
import type { SgpMainContext } from './context'
import { SgpHttpClientController } from './http-client-controller'
import { SgpProtocolController } from './protocol-controller'

vi.mock('../akari-protocol', () => ({
  AkariProtocolMain: { shouldNotHaveBody: () => false }
}))

it('retries a cross-region match history request on the original server with its token', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ games: [] }))
  const httpClient = axios.create({ adapter: 'fetch', env: { fetch } })
  rax.attach(httpClient)

  let handle!: AkariProtocolDomainHandler
  const context = {
    httpClient,
    leagueClient: { data: { entitlements: { token: { accessToken: 'test-token' } } } },
    state: {
      availability: { sgpServerId: 'NA1' },
      leagueServers: {
        servers: {
          NA1: { common: 'https://common.example' },
          EUW1: { matchHistory: 'https://history.example' }
        }
      },
      setConnectionSuccessesCount: vi.fn()
    },
    mobxUtils: { reaction: vi.fn() },
    protocol: {
      registerDomain: (_domain: string, handler: AkariProtocolDomainHandler) => {
        handle = handler
      }
    }
  } as unknown as SgpMainContext

  new SgpHttpClientController(context).init()
  new SgpProtocolController(context).register()

  const response = await handle(
    '/games',
    new Request('akari://sgp/games', {
      headers: { [AKARI_HEADER_SGP_SERVER_ID]: 'EUW1', [AKARI_HEADER_TOKEN_TYPE]: 'entitlements' }
    }),
    {}
  )

  expect(await response.json()).toEqual({ games: [] })
  expect(fetch).toHaveBeenCalledTimes(2)
  for (const [input] of fetch.mock.calls) {
    const request = new Request(input)
    expect(request.url).toBe('https://history.example/games')
    expect(request.headers.get('authorization')).toBe('Bearer test-token')
  }
})
