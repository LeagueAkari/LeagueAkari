import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'

import type { ChampionOffer } from './plan'

export function usePurchaseChampionName() {
  const { champions } = useAkariResourceProvider()

  return ({ id, name }: Pick<ChampionOffer, 'id' | 'name'>) => {
    const title = champions.name(id)

    return title === String(id) ? name : title
  }
}
