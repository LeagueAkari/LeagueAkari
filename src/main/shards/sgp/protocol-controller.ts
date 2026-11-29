import { AKARI_PROXY_REQUEST_ID_HEADER } from '@shared/akari-protocol/proxy-request-cancellation'
import { formatError } from '@shared/utils/errors'
import { type AxiosResponse, isAxiosError } from 'axios'

import { AkariProtocolMain } from '../akari-protocol'
import type { SgpMainContext } from './context'

export class SgpProtocolController {
  constructor(private readonly context: SgpMainContext) {}

  register() {
    const { httpClient, logger, protocol } = this.context

    protocol.registerDomain('sgp', async (uri, req, context) => {
      const reqHeaders: Record<string, string> = {}
      req.headers.forEach((value, key) => {
        reqHeaders[key] = value
      })
      delete reqHeaders[AKARI_PROXY_REQUEST_ID_HEADER]

      let res: AxiosResponse

      try {
        res = await httpClient.request({
          method: req.method,
          url: uri,
          data: req.body ? AkariProtocolMain.convertWebStreamToNodeStream(req.body) : undefined,
          headers: reqHeaders,
          responseType: 'stream',
          signal: context.signal
        })
      } catch (error) {
        if (!isAxiosError(error) || !error.response) {
          logger.warn(`Failed to proxy SGP request`, error)

          return new Response(formatError(error), {
            headers: { 'Content-Type': 'text/plain' },
            status: 500
          })
        }

        res = error.response
      }

      const resHeaders = Object.fromEntries(
        Object.entries(res.headers).filter(([_, value]) => typeof value === 'string')
      )

      return new Response(
        req.method === 'HEAD' || AkariProtocolMain.shouldNotHaveBody(res.status) ? null : res.data,
        {
          statusText: res.statusText,
          headers: resHeaders,
          status: res.status
        }
      )
    })
  }
}
