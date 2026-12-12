import { TimeoutTask } from '@main/utils/timer'
import { parseGtimgHeroList } from '@shared/data-adapter/gtimg'
import { parseGtimgGuideCatalog } from '@shared/data-adapter/gtimg/guide-resources'
import { EXTRA_ASSETS_GTIMG_FEATURE_GATE } from '@shared/shards/feature-gating/keys'

import {
  type ExtraAssetsMainContext,
  GTIMG_HERO_LIST_UPDATE_INTERVAL,
  GTIMG_KIWI_AUGMENTS_UPDATE_INTERVAL
} from './context'

export class ExtraAssetsRefreshController {
  private _gtimgHeroListTask = new TimeoutTask(this._updateGtimgHeroList.bind(this))
  private _gtimgKiwiAugmentsTask = new TimeoutTask(this._updateGtimgKiwiAugments.bind(this))

  private _gtimgAbortController: AbortController | null = null
  private _disposeGtimgGateWatcher: (() => void) | null = null

  constructor(private readonly _context: ExtraAssetsMainContext) {}

  start() {
    this._disposeGtimgGateWatcher = this._context.mobxUtils.reaction(
      () => {
        const gate = this._context.featureGating.getEvaluation(
          EXTRA_ASSETS_GTIMG_FEATURE_GATE,
          true
        )
        return !gate.configured || gate.enabled
      },
      (enabled) => {
        this._stopGtimg()
        this._context.gtimg.setEnabled(enabled)

        if (enabled) {
          this._gtimgAbortController = new AbortController()
          void this._updateGtimgHeroList()
          void this._updateGtimgKiwiAugments()
        }
      },
      { fireImmediately: true }
    )
  }

  dispose() {
    this._disposeGtimgGateWatcher?.()
    this._disposeGtimgGateWatcher = null

    this._context.gtimg.setEnabled(false)
    this._stopGtimg()
  }

  private _stopGtimg() {
    this._gtimgAbortController?.abort()
    this._gtimgAbortController = null

    this._gtimgHeroListTask.cancel()
    this._gtimgKiwiAugmentsTask.cancel()

    this._context.gtimg.setHeroList(null)
    this._context.gtimg.setClassicHeroes(null)
    this._context.gtimg.setKiwiAugments(null)

    for (const kind of ['items', 'perks', 'spells'] as const) {
      this._context.gtimg.setGuideCatalog({ kind, entries: {} })
    }
  }

  private async _updateGtimgHeroList() {
    const signal = this._gtimgAbortController?.signal
    if (!signal) {
      return
    }

    const { gtimg, gtimgApi, logger } = this._context

    const update = async <T>(label: string, request: Promise<T>, publish: (data: T) => void) => {
      try {
        const data = await request
        if (!signal.aborted) {
          publish(data)
        }
      } catch (error) {
        if (!signal.aborted) {
          logger.warn(`Gtimg: failed to update ${label}`, error)
        }
      }
    }

    logger.info('Gtimg: updating "hero_list"')
    await Promise.all([
      ...(['items', 'perks', 'spells'] as const).map((kind) =>
        update(kind, gtimgApi.getGuideCatalog(kind, signal), (response) => {
          gtimg.setGuideCatalog(parseGtimgGuideCatalog(kind, response.data))
        })
      ),
      update('hero list', gtimgApi.getHeroList(signal), (heroes) => {
        gtimg.setHeroList(parseGtimgHeroList(heroes))
      }),
      update('classic hero list', gtimgApi.getClassicHeroes(signal), (heroes) => {
        gtimg.setClassicHeroes(heroes.heroes)
      })
    ])

    if (!signal.aborted) {
      this._gtimgHeroListTask.start({ delay: GTIMG_HERO_LIST_UPDATE_INTERVAL })
    }
  }

  /**
   * 强制刷新 gtimg 英雄列表（含大乱斗周免标记），供渲染进程手动刷新入口共用，
   * 成功时返回最新的英雄列表，失败或功能关闭时返回 null。
   */
  async refreshGtimgHeroList() {
    if (!this._gtimgAbortController) {
      this._gtimgAbortController = new AbortController()
    }
    await this._updateGtimgHeroList()
    return this._context.gtimg.heroList
  }

  /**
   * 拉取官方大乱斗免费英雄名单（对应「每周免费英雄」页面），
   * 供渲染进程在页面加载时自动同步，成功时返回英雄 id 列表。
   */
  async refreshAramFreeChampions(): Promise<number[] | null> {
    const { logger, weekFreeApi } = this._context

    try {
      logger.info('LOL QQ: updating ARAM free champion list')
      const ids = await weekFreeApi.getAramFreeChampionIds()

      if (!ids.length) {
        logger.warn('LOL QQ: ARAM free champion list is empty')
        return null
      }

      logger.info(`LOL QQ: updated ARAM free champion list (${ids.length} items)`)
      return ids
    } catch (error) {
      logger.warn('LOL QQ: failed to update ARAM free champion list', error)
      return null
    }
  }

  /**
   * 拉取当期召唤师峡谷每周免费英雄名单（同一「每周免费英雄」数据源的 freeHero 字段），
   * 供渲染进程在页面加载时自动同步，成功时返回英雄 id 列表。
   */
  async refreshRiftFreeChampions(): Promise<number[] | null> {
    const { logger, weekFreeApi } = this._context

    try {
      logger.info('LOL QQ: updating Rift free champion list')
      const ids = await weekFreeApi.getRiftFreeChampionIds()

      if (!ids.length) {
        logger.warn('LOL QQ: Rift free champion list is empty')
        return null
      }

      logger.info(`LOL QQ: updated Rift free champion list (${ids.length} items)`)
      return ids
    } catch (error) {
      logger.warn('LOL QQ: failed to update Rift free champion list', error)
      return null
    }
  }

  private async _updateGtimgKiwiAugments() {
    const signal = this._gtimgAbortController?.signal
    if (!signal) {
      return
    }

    const { gtimg, gtimgApi, logger } = this._context

    try {
      logger.info('Gtimg: updating "kiwi_augments"')
      const kiwiAugments = await gtimgApi.getKiwiAugments(signal)

      if (!signal.aborted) {
        gtimg.setKiwiAugments(kiwiAugments)
      }
    } catch (error) {
      if (signal.aborted) {
        return
      }

      logger.warn('Gtimg: failed to update kiwi augments', error)
    } finally {
      if (!signal.aborted) {
        this._gtimgKiwiAugmentsTask.start({ delay: GTIMG_KIWI_AUGMENTS_UPDATE_INTERVAL })
      }
    }
  }
}
