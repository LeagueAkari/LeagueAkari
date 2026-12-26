import {
  type AutoPositionPreferenceUpdate,
  createDefaultAutoPositionPreferences
} from '@shared/shards/auto-gameflow'
import { describe, expect, it, vi } from 'vitest'

import { SetterSettingService } from '../setting-factory/setter-setting-service'
import { AUTO_GAMEFLOW_MAIN_NAMESPACE, type AutoGameflowMainContext } from './context'
import { AutoGameflowIpcHandlers } from './ipc-handlers'
import { autoPositionPreferencesSchema } from './setting-schemas'

function createPositionSettings() {
  const settings = { autoPositionPreferences: createDefaultAutoPositionPreferences() }
  const settingService = new SetterSettingService(
    { _delayed: { add: vi.fn() } } as any,
    AUTO_GAMEFLOW_MAIN_NAMESPACE,
    {
      autoPositionPreferences: {
        default: settings.autoPositionPreferences,
        schema: autoPositionPreferencesSchema
      }
    },
    settings,
    { warn: vi.fn() } as any
  )
  const handlers: Record<
    string,
    (event: unknown, input: AutoPositionPreferenceUpdate) => Promise<void>
  > = {}
  const context = {
    namespace: AUTO_GAMEFLOW_MAIN_NAMESPACE,
    settings,
    settingService,
    ipc: {
      onCall: vi.fn((_namespace, name, handler) => {
        handlers[name] = handler
      })
    }
  }

  new AutoGameflowIpcHandlers(
    context as unknown as AutoGameflowMainContext,
    {} as any,
    {} as any
  ).register()

  return {
    settings,
    update: (input: AutoPositionPreferenceUpdate) =>
      handlers.updateAutoPositionPreference(undefined, input)
  }
}

describe('auto position preference edits', () => {
  it('keeps both mode toggles when edits arrive before either save completes', async () => {
    const { settings, update } = createPositionSettings()

    await Promise.all([
      update({ queueKey: 'rankedSolo', field: 'enabled', value: false }),
      update({ queueKey: 'rankedFlex', field: 'enabled', value: false })
    ])

    expect(settings.autoPositionPreferences.rankedSolo.enabled).toBe(false)
    expect(settings.autoPositionPreferences.rankedFlex.enabled).toBe(false)
  })

  it('swaps a duplicate position against the latest pair in edit order', async () => {
    const { settings, update } = createPositionSettings()

    await Promise.all([
      update({ queueKey: 'rankedSolo', field: 'firstPreference', value: 'TOP' }),
      update({ queueKey: 'rankedSolo', field: 'secondPreference', value: 'JUNGLE' }),
      update({ queueKey: 'rankedSolo', field: 'firstPreference', value: 'JUNGLE' })
    ])

    expect(settings.autoPositionPreferences.rankedSolo).toEqual({
      enabled: true,
      firstPreference: 'JUNGLE',
      secondPreference: 'TOP'
    })
  })
})
