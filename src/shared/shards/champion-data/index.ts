import type { OpggChampionDataPreferences } from '@shared/types/champion-data'
import type { OpggChampionDataSnapshot } from '@shared/types/champion-data/opgg'

export const CHAMPION_DATA_MAIN_NAMESPACE = 'champion-data-main'
export const CHAMPION_DATA_OPGG_NAMESPACE = `${CHAMPION_DATA_MAIN_NAMESPACE}/opgg`
export const CHAMPION_DATA_QQ101_NAMESPACE = `${CHAMPION_DATA_MAIN_NAMESPACE}/qq101`

export function createOpggSnapshot(
  preferences: OpggChampionDataPreferences = {
    mode: 'ranked',
    position: 'all',
    region: 'global',
    tier: 'all'
  }
): OpggChampionDataSnapshot {
  return {
    activePage: null,
    openedPages: [],
    pages: {},
    overviewState: {
      status: 'idle',
      error: null,
      stale: true,
      query: { ...preferences, championId: null, version: null },
      version: null,
      versions: []
    },
    query: { ...preferences, championId: null, version: null },
    version: null,
    versions: [],
    status: 'idle',
    error: null,
    overview: null,
    champion: null
  }
}
