import { AKARI_PROXY_REQUEST_ID_HEADER } from '@shared/akari-protocol/proxy-request-cancellation'
import { type AxiosResponse, isAxiosError } from 'axios'
import type { Readable } from 'node:stream'

import { AkariProtocolMain } from '../akari-protocol'
import { LeagueClientLcuUninitializedError, type LeagueClientMainContext } from './context'

export class LeagueClientProtocolController {
  constructor(private readonly _context: LeagueClientMainContext) {}

  register() {
    this._context.protocol.registerDomain('league-client', async (uri, req, context) => {
      const reqHeaders: Record<string, string> = {}
      req.headers.forEach((value, key) => {
        reqHeaders[key] = value
      })
      delete reqHeaders[AKARI_PROXY_REQUEST_ID_HEADER]

      let res: AxiosResponse<Readable>

      try {
        res = await this._context.leagueClient.request<Readable>({
          method: req.method,
          url: uri,
          data: req.body ? AkariProtocolMain.convertWebStreamToNodeStream(req.body) : undefined,
          responseType: 'stream',
          headers: reqHeaders,
          signal: context.signal
        })
      } catch (error) {
        if (!isAxiosError<Readable>(error) || !error.response) {
          this._context.logger.warn(`Failed to LeagueClient request`, error)

          if (error instanceof LeagueClientLcuUninitializedError) {
            return new Response(JSON.stringify({ error: error.name }), {
              headers: { 'Content-Type': 'application/json' },
              status: 503
            })
          }

          return new Response((error as Error).message, {
            headers: { 'Content-Type': 'text/plain' },
            status: 500
          })
        }

        res = error.response
      }

      const resHeaders = Object.fromEntries(
        Object.entries(res.headers).filter(([_, value]) => typeof value === 'string')
      )

      const noBody = req.method === 'HEAD' || AkariProtocolMain.shouldNotHaveBody(res.status)
      if (noBody) {
        res.data.resume()
      }

      return new Response(noBody ? null : res.data, {
        statusText: res.statusText,
        headers: resHeaders,
        status: res.status
      })
    })
  }

  dispose() {
    this._context.protocol.unregisterDomain('league-client')
  }
}
