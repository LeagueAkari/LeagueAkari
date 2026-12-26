import { LoginQueueState } from '@shared/types/league-client/login'
import { AxiosInstance } from 'axios'

import type { HttpApiRequestOptions } from '../request-options'

export class LoginHttpApi {
  constructor(private _http: AxiosInstance) {}

  getLoginQueueState(options: HttpApiRequestOptions = {}) {
    return this._http.get<LoginQueueState>('/lol-login/v1/login-queue-state', {
      signal: options.signal
    })
  }
}
