import { createChampionDataAutomationSettings } from '@shared/shards/champion-data/automation'
import { createChampionDataSourcePreferences } from '@shared/shards/champion-data/source-preferences'
import type {
  FlashPosition,
  OpggChampionDataPreferences,
  Qq101ChampionDataPreferences
} from '@shared/types/champion-data'
import { makeAutoObservable, observableRef } from 'mobx'

export class ChampionDataSettings {
  automation = createChampionDataAutomationSettings()
  sourcePreferences = createChampionDataSourcePreferences()
  flashPosition: FlashPosition = 'auto'
  opggPreferences: OpggChampionDataPreferences = {
    mode: 'ranked',
    position: 'all',
    region: 'global',
    tier: 'all'
  }
  qq101Preferences: Qq101ChampionDataPreferences = {
    mode: 'ranked',
    position: 'all',
    patch: null,
    tier: 255
  }

  constructor() {
    makeAutoObservable(this, {
      automation: observableRef,
      sourcePreferences: observableRef,
      opggPreferences: observableRef,
      qq101Preferences: observableRef
    })
  }

  setOpggPreferences(preferences: OpggChampionDataPreferences) {
    this.opggPreferences = preferences
  }

  setQq101Preferences(preferences: Qq101ChampionDataPreferences) {
    this.qq101Preferences = preferences
  }
}
