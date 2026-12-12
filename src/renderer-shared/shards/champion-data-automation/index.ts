import { Dep, Shard } from '@shared/akari-shard'
import { CHAMPION_DATA_MAIN_NAMESPACE } from '@shared/shards/champion-data'

import { PiniaMobxUtilsRenderer } from '../pinia-mobx-utils'
import { useChampionDataAutomationStore } from './store'

@Shard(ChampionDataAutomationRenderer.id)
export class ChampionDataAutomationRenderer {
  static readonly id = 'champion-data-automation-renderer'

  constructor(
    @Dep(PiniaMobxUtilsRenderer) private readonly _piniaMobxUtils: PiniaMobxUtilsRenderer
  ) {}

  async onInit() {
    await this._piniaMobxUtils.sync(
      CHAMPION_DATA_MAIN_NAMESPACE,
      'automationStatus',
      useChampionDataAutomationStore()
    )
  }
}
