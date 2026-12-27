import { i18next } from '@main/i18n'
import type { Action } from '@shared/types/league-client/champ-select'
import { compareShallow, computed } from 'mobx'

import type { AutoSelectActionExecutor } from './action-executor'
import { getPhaseCalibratedDelayMs } from './computed-state'
import type { AutoSelectMainContext } from './context'
import type { AutoSelectLocalMessageService } from './local-message-service'
import type { DelayedBanPick } from './state'

function isSameLockIn(task: DelayedBanPick | null, action: Action, championId: number) {
  return (
    task?.completed &&
    task.championId === championId &&
    task.actionId === action.id &&
    task.actorCellId === action.actorCellId
  )
}

export class AutoSelectBanPickController {
  constructor(
    private readonly _context: AutoSelectMainContext,
    private readonly _localMessage: AutoSelectLocalMessageService,
    private readonly _actionExecutor: AutoSelectActionExecutor
  ) {}

  watch() {
    this._watchBan()
    this._watchPick()
  }

  private _watchBan() {
    const { logger, mobxUtils, state } = this._context

    const banContext = computed(
      () => {
        const banConfig = state.activeGroupConfig
        const expected = state.expectedBans

        if (!banConfig || !expected) {
          return null
        }

        if (!banConfig.ban.enabled || banConfig.temporarilyDisabled) {
          return null
        }

        // 非 ban 环节，或者没有 activeAction，则不生效
        if ((state.move !== 'complete-ban' && state.move !== 'show-ban') || !state.activeAction) {
          return null
        }

        const expectedBan = expected.find((champion) => champion.status === 'bannable')

        if (!expectedBan) {
          return null
        }

        const configuredDelayMs = banConfig.ban.delaySeconds * 1e3
        const targetOffsetMs =
          banConfig.ban.strategy === 'show-and-lock-in' && state.move === 'complete-ban'
            ? configuredDelayMs * 2
            : configuredDelayMs

        return {
          move: state.move,
          activeAction: state.activeAction,
          expectedBan,
          delayMs: getPhaseCalibratedDelayMs({
            configuredDelayMs,
            targetOffsetMs,
            timer: state.correctedTimer
          }),
          strategy: banConfig.ban.strategy
        } as const
      },
      { equals: compareShallow }
    )

    // --- ban ---
    mobxUtils.reaction(
      () => banContext.get(),
      (context) => {
        if (!context) {
          // 不生效的场合，将立即尝试取消之前设置的任何计时器，并清除状态
          if (state.delayedBanTask) {
            clearTimeout(state.delayedBanTask.timerId)
            state.setDelayedBan(null)
          }

          return
        }

        const { move, activeAction, expectedBan, delayMs, strategy } = context

        // just-show 逻辑相对特殊，将 complete-ban 视为完成阶段
        // 一旦已经选择了英雄（无论是否是预期），都会立即视为完成，并不再进行任何操作
        if (move === 'complete-ban') {
          if (strategy === 'just-show' && activeAction.championId) {
            if (state.delayedBanTask) {
              clearTimeout(state.delayedBanTask.timerId)
              state.setDelayedBan(null)

              if (activeAction.championId !== expectedBan.id) {
                logger.info(
                  `Already banned ${this._actionExecutor.championNameWithId(activeAction.championId)}, didn't change it, move=${move}`
                )
              }

              return
            }
          }
        }

        // 额外的处理：在立即锁定策略下，可能会有极为短暂的切换到 complete-ban 的过渡态，可以直接忽略
        // 这是因为 champ-select session 需要从 *空选* 到 *亮出* 到 *锁定* 三种状态的依次切换
        if (
          strategy === 'lock-in-immediately' &&
          move === 'complete-ban' &&
          isSameLockIn(state.delayedBanTask, activeAction, expectedBan.id)
        ) {
          return
        }

        const completed =
          strategy === 'lock-in-immediately' ||
          (strategy === 'show-and-lock-in' && move === 'complete-ban')

        if (state.delayedBanTask) {
          clearTimeout(state.delayedBanTask.timerId)
        }

        if (
          !state.delayedBanTask ||
          state.delayedBanTask.championId !== expectedBan.id ||
          state.delayedBanTask.completed !== completed
        ) {
          this._localMessage.send(
            completed
              ? i18next.t('auto-select-main.complete-ban', {
                  seconds: (delayMs / 1e3).toFixed(1),
                  champion: this._actionExecutor.championNameWithId(expectedBan.id)
                })
              : i18next.t('auto-select-main.show-ban', {
                  seconds: (delayMs / 1e3).toFixed(1),
                  champion: this._actionExecutor.championNameWithId(expectedBan.id)
                })
          )

          logger.info(
            `Delayed ban champion=${this._actionExecutor.championNameWithId(expectedBan.id)} completed=${completed} move=${move} strategy=${strategy} delayedMs=${delayMs}`
          )
        }

        const timerId = setTimeout(() => {
          this._actionExecutor.ban(expectedBan.id, activeAction.id, completed).finally(() => {
            if (state.delayedBanTask?.timerId === timerId) {
              state.setDelayedBan(null)
            }
          })
        }, delayMs)

        state.setDelayedBan({
          actionId: activeAction.id,
          actorCellId: activeAction.actorCellId,
          isPickIntent: false,
          completed,
          championId: expectedBan.id,
          delayMs,
          startAt: state.delayedBan?.startAt ?? Date.now(),
          finishAt: Date.now() + delayMs,
          timerId
        })
      }
    )
  }

  private _watchPick() {
    const { logger, mobxUtils, state } = this._context

    const pickContext = computed(
      () => {
        const pickConfig = state.activeGroupConfig
        if (!pickConfig?.pick.enabled || pickConfig.temporarilyDisabled) {
          return null
        }

        // 预选可以提前使用自己的下一次 Pick，正式选人只处理当前动作。
        const { move } = state
        const isPickIntent = move === 'pick-intent'
        const pickAction = isPickIntent ? state.firstUnfinishedPickAction : state.activeAction
        if (pickAction?.type !== 'pick') {
          return null
        }

        if (isPickIntent && (!pickConfig.pick.showIntent || pickAction.championId)) {
          return null
        }

        const expectedPick = state.expectedPicks?.find(
          (champion) =>
            champion.status === 'pickable' ||
            champion.status === 'subset-pickable' ||
            (pickConfig.pick.ignoreIntent && champion.status === 'pick-intented')
        )

        if (!expectedPick) {
          return null
        }

        const configuredDelayMs = pickConfig.pick.delaySeconds * 1e3
        const targetOffsetMs =
          pickConfig.pick.strategy === 'show-and-lock-in' && move === 'complete-pick'
            ? configuredDelayMs * 2
            : configuredDelayMs

        return {
          move,
          isPickIntent,
          pickAction,
          expectedPick,
          delayMs: getPhaseCalibratedDelayMs({
            configuredDelayMs,
            targetOffsetMs,
            timer: state.correctedTimer
          }),
          strategy: pickConfig.pick.strategy
        } as const
      },
      { equals: compareShallow }
    )

    // --- pick ---
    mobxUtils.reaction(
      () => pickContext.get(),
      (context) => {
        if (!context) {
          // 不生效的场合，将立即尝试取消之前设置的任何计时器，并清除状态
          if (state.delayedPickTask) {
            clearTimeout(state.delayedPickTask.timerId)
            state.setDelayedPick(null)
          }

          return
        }

        const { move, isPickIntent, pickAction, expectedPick, delayMs, strategy } = context

        if (move === 'complete-pick' && strategy === 'just-show' && pickAction.championId) {
          if (state.delayedPickTask) {
            clearTimeout(state.delayedPickTask.timerId)
            state.setDelayedPick(null)
          }

          if (pickAction.championId !== expectedPick.id) {
            logger.info(
              `Already picked ${this._actionExecutor.championNameWithId(pickAction.championId)}, didn't change it, move=${move}`
            )
          }

          return
        }

        // 同 ban 逻辑。忽略短暂中间态
        if (
          strategy === 'lock-in-immediately' &&
          move === 'complete-pick' &&
          isSameLockIn(state.delayedPickTask, pickAction, expectedPick.id)
        ) {
          return
        }

        const completed =
          !isPickIntent &&
          (move === 'show-subset-pick' || // subset pick should complete immediately
            move === 'complete-subset-pick' ||
            strategy === 'lock-in-immediately' ||
            (strategy === 'show-and-lock-in' && move === 'complete-pick'))

        if (state.delayedPickTask) {
          clearTimeout(state.delayedPickTask.timerId)
        }

        if (
          !state.delayedPickTask ||
          state.delayedPickTask.championId !== expectedPick.id ||
          state.delayedPickTask.completed !== completed
        ) {
          if (isPickIntent) {
            this._localMessage.send(
              i18next.t('auto-select-main.intent-pick', {
                seconds: (delayMs / 1e3).toFixed(1),
                champion: this._actionExecutor.championNameWithId(expectedPick.id)
              })
            )

            logger.info(
              `Delayed pick intent champion=${this._actionExecutor.championNameWithId(expectedPick.id)} completed=${completed} move=${move} strategy=${strategy} delayedMs=${delayMs}`
            )
          } else {
            this._localMessage.send(
              completed
                ? i18next.t('auto-select-main.complete-pick', {
                    seconds: (delayMs / 1e3).toFixed(1),
                    champion: this._actionExecutor.championNameWithId(expectedPick.id)
                  })
                : i18next.t('auto-select-main.show-pick', {
                    seconds: (delayMs / 1e3).toFixed(1),
                    champion: this._actionExecutor.championNameWithId(expectedPick.id)
                  })
            )

            logger.info(
              `Delayed pick champion=${this._actionExecutor.championNameWithId(expectedPick.id)} completed=${completed} move=${move} strategy=${strategy} delayedMs=${delayMs}`
            )
          }
        }

        const execute = isPickIntent
          ? () => this._actionExecutor.intent(expectedPick.id, pickAction.id)
          : () => this._actionExecutor.pick(expectedPick.id, pickAction.id, completed)

        const timerId = setTimeout(() => {
          execute().finally(() => {
            if (state.delayedPickTask?.timerId === timerId) {
              state.setDelayedPick(null)
            }
          })
        }, delayMs)

        state.setDelayedPick({
          actionId: pickAction.id,
          actorCellId: pickAction.actorCellId,
          isPickIntent,
          completed,
          championId: expectedPick.id,
          delayMs,
          startAt: state.delayedPick?.startAt ?? Date.now(),
          finishAt: Date.now() + delayMs,
          timerId
        })
      }
    )
  }
}
