import type {
  ChampionCatalogItem,
  ChampionEntitlement,
  ChampionInventoryItem,
  ChampionPurchaseKey,
  ChampionPurchaseResponse,
  GiftableFriend
} from '@shared/types/league-client/store'
import { AxiosInstance } from 'axios'

import type { HttpApiRequestOptions } from '../request-options'

export class StoreHttpApi {
  constructor(private _http: AxiosInstance) {}

  getGiftableFriends(options: HttpApiRequestOptions = {}) {
    return this._http.get<GiftableFriend[]>('/lol-store/v1/giftablefriends', {
      signal: options.signal
    })
  }

  getChampionCatalog(options: HttpApiRequestOptions = {}) {
    return this._http.get<ChampionCatalogItem[]>('/lol-store/v1/catalog', {
      params: { inventoryType: JSON.stringify(['CHAMPION']) },
      signal: options.signal
    })
  }

  getChampionInventory(options: HttpApiRequestOptions = {}) {
    return this._http.get<ChampionInventoryItem[]>('/lol-inventory/v2/inventory/CHAMPION', {
      signal: options.signal
    })
  }

  getChampionEntitlements(summonerId: number, options: HttpApiRequestOptions = {}) {
    return this._http.get<ChampionEntitlement[]>(
      `/lol-champions/v1/inventories/${summonerId}/champions-minimal`,
      { signal: options.signal }
    )
  }

  async getBlueEssence(options: HttpApiRequestOptions = {}) {
    const response = await this._http.get<{ lol_blue_essence: number }>(
      '/lol-inventory/v1/wallet/lol_blue_essence',
      {
        signal: options.signal
      }
    )

    const balance = response.data.lol_blue_essence
    if (!Number.isSafeInteger(balance) || balance < 0) {
      throw new Error('Invalid blue essence balance')
    }

    return response
  }

  purchaseChampionWithBlueEssence(itemKey: ChampionPurchaseKey, price: number) {
    return this._http.post<ChampionPurchaseResponse>('/lol-purchase-widget/v2/purchaseItems', {
      items: [
        {
          itemKey,
          quantity: 1,
          source: 'collections',
          purchaseCurrencyInfo: { currencyType: 'IP', price, purchasable: true }
        }
      ]
    })
  }
}
