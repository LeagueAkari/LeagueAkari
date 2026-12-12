import { createChampionDataAutomationSettings } from '@shared/shards/champion-data/automation'
import {
  createChampionDataSourcePreferences,
  getChampionDataSourceStates
} from '@shared/shards/champion-data/source-preferences'
import type {
  FlashPosition,
  OpggChampionDataPreferences,
  Qq101ChampionDataPreferences
} from '@shared/types/champion-data'
import { computed, makeAutoObservable, makeObservable, observable, observableRef } from 'mobx'

import type { AkariSecondaryWindow } from '../window-manager/secondary-window/window'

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

export class ChampionDataState {
  readonly opgg = { enabled: true }
  readonly qq101 = { enabled: true }

  constructor(
    private readonly _settings: ChampionDataSettings,
    private readonly _window: Pick<AkariSecondaryWindow, 'settings' | 'state'>
  ) {
    makeObservable(this, {
      opgg: observable,
      qq101: observable,
      canAutoApplyRunes: computed
    })
  }

  get canAutoApplyRunes() {
    const { settings, state } = this._window
    if (!settings.enabled || !state.ready || !state.show || !this._settings.automation.enabled) {
      return false
    }

    const sources = getChampionDataSourceStates(this._settings.sourcePreferences, this)
    return Object.values(sources).some((source) => source.canRequest)
  }
}
