import type { AxiosInstance } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { LobbyHttpApi } from './lobby'

function createHttpMock() {
  const put = vi.fn().mockResolvedValue({ data: {} })
  const http = {
    put
  } as unknown as AxiosInstance

  return { http, put }
}

describe('LobbyHttpApi.setPositionPreferences', () => {
  it('sends PUT to localMember position-preferences with primary and secondary roles', async () => {
    const { http, put } = createHttpMock()
    const api = new LobbyHttpApi(http)

    await api.setPositionPreferences('JUNGLE', 'TOP')

    expect(put).toHaveBeenCalledTimes(1)
    expect(put).toHaveBeenCalledWith(
      '/lol-lobby/v2/lobby/members/localMember/position-preferences',
      {
        firstPreference: 'JUNGLE',
        secondPreference: 'TOP'
      },
      {
        signal: undefined
      }
    )
  })

  it('supports FILL with UNSELECTED secondary preference and forwards request options', async () => {
    const { http, put } = createHttpMock()
    const api = new LobbyHttpApi(http)
    const controller = new AbortController()

    await api.setPositionPreferences('FILL', 'UNSELECTED', { signal: controller.signal })

    expect(put).toHaveBeenCalledTimes(1)
    expect(put).toHaveBeenCalledWith(
      '/lol-lobby/v2/lobby/members/localMember/position-preferences',
      {
        firstPreference: 'FILL',
        secondPreference: 'UNSELECTED'
      },
      {
        signal: controller.signal
      }
    )
  })
})
