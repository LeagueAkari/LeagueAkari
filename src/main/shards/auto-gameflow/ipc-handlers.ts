import {
  type AutoPositionPreferenceUpdate,
  autoPositionPreferenceUpdateSchema,
  updateAutoPositionPreferencePair
} from '@shared/shards/auto-gameflow'
import PQueue from 'p-queue'

import type { AutoGameflowActionController } from './action-controller'
import type { AutoGameflowMainContext } from './context'
import type { AutoGameflowMatchmakingController } from './matchmaking-controller'

export class AutoGameflowIpcHandlers {
  private readonly _positionPreferenceWrites = new PQueue({ concurrency: 1 })

  constructor(
    private readonly _context: AutoGameflowMainContext,
    private readonly _actionController: AutoGameflowActionController,
    private readonly _matchmaking: AutoGameflowMatchmakingController
  ) {}

  register() {
    const { ipc, namespace, state } = this._context

    ipc.onCall(namespace, 'cancelAutoAccept', () => {
      this._actionController.cancelAutoAccept('normal')
    })

    ipc.onCall(namespace, 'cancelAutoMatchmaking', () => {
      this._matchmaking.cancelAutoMatchmaking('normal')
    })

    ipc.onCall(namespace, 'setFriendsToBeInvited', (_, puuids: string[]) => {
      state.setFriendsToBeInvited(puuids)
    })

    ipc.onCall(namespace, 'updateAutoPositionPreference', (_, input: unknown) => {
      const update = autoPositionPreferenceUpdateSchema.parse(input)

      // set() 异步提交状态，等上一次提交后再读取最新的各模式设置。
      return this._positionPreferenceWrites.add(() => this._updatePositionPreference(update))
    })
  }

  private _updatePositionPreference({ queueKey, field, value }: AutoPositionPreferenceUpdate) {
    const { settings, settingService } = this._context
    const current = settings.autoPositionPreferences
    const rule = current[queueKey]

    return settingService.set('autoPositionPreferences', {
      ...current,
      [queueKey]:
        field === 'enabled'
          ? { ...rule, enabled: value }
          : updateAutoPositionPreferencePair(rule, field, value)
    })
  }
}
