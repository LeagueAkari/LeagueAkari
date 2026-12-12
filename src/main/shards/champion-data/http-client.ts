import type { CreateAxiosDefaults } from 'axios'
import * as rax from 'retry-axios'

import type { NetworkMain } from '../network'
import { closeResponseStreamBeforeRetry } from '../network/axios-client'

export function createChampionDataHttpClient(network: NetworkMain, defaults: CreateAxiosDefaults) {
  const http = network.createAxiosClient({
    timeout: 8_000,
    ...defaults,
    raxConfig: { retry: 1, onRetryAttempt: closeResponseStreamBeforeRetry }
  })
  rax.attach(http)

  return http
}
