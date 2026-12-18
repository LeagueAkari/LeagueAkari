import { Config, Dep, IAkariShardInitDispose, Shard } from '@shared/akari-shard'

import { AkariIpcRenderer } from '../ipc'
import { PiniaMobxUtilsRenderer } from '../pinia-mobx-utils'
import {
  EXTRA_ASSETS_MAIN_NAMESPACE,
  EXTRA_ASSETS_RENDERER_NAMESPACE,
  type ExtraAssetsRendererConfig,
  type ExtraAssetsRendererContext
} from './context'
import { syncExtraAssetsState } from './state-sync'

@Shard(ExtraAssetsRenderer.id)
export class ExtraAssetsRenderer implements IAkariShardInitDispose {
  static id = EXTRA_ASSETS_RENDERER_NAMESPACE

  private readonly _context: ExtraAssetsRendererContext

  constructor(
    @Dep(PiniaMobxUtilsRenderer) piniaMobxUtils: PiniaMobxUtilsRenderer,
    @Dep(AkariIpcRenderer) private readonly _ipc: AkariIpcRenderer,
    @Config() private readonly _config?: ExtraAssetsRendererConfig
  ) {
    this._context = {
      piniaMobxUtils
    }
  }

  async onInit() {
    await syncExtraAssetsState(this._context, this._config)
  }

  /** 进行中的周免拉取，两个周免名单共用同一次 IPC，避免重复下载同一份数据 */
  private _weekFreePromise: Promise<{ aram: number[]; rift: number[] } | null> | null = null

  /**
   * 请求主进程拉取官方周免名单（大乱斗 + 峡谷，一次拉取同时返回），
   * 并发调用共用同一次请求，失败时返回 null。
   */
  async refreshWeekFreeChampions(): Promise<{ aram: number[]; rift: number[] } | null> {
    if (!this._weekFreePromise) {
      this._weekFreePromise = this._ipc
        .call<{ aram: number[]; rift: number[] } | null>(
          EXTRA_ASSETS_MAIN_NAMESPACE,
          'refreshWeekFreeChampions'
        )
        .finally(() => {
          this._weekFreePromise = null
        })
    }

    return this._weekFreePromise
  }
}
