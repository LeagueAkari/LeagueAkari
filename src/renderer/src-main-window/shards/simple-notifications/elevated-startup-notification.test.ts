import { beforeEach, describe, expect, test, vi } from 'vitest'

import { createElevatedStartupNotificationSetup } from './elevated-startup-notification'

const mocks = vi.hoisted(() => ({
  appCommonStore: {
    isElevated: false,
    nativeSupport: {
      nativeInput: {
        available: false,
        availableOnCurrentPlatform: true,
        requiresElevation: true
      }
    }
  },
  info: vi.fn(),
  warning: vi.fn()
}))

vi.mock('@renderer-shared/shards/app-common/store', () => ({
  useAppCommonStore: () => mocks.appCommonStore
}))
vi.mock('i18next-vue', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
vi.mock('naive-ui', () => ({
  useNotification: () => ({ info: mocks.info, warning: mocks.warning })
}))

describe('elevated startup notification', () => {
  beforeEach(() => {
    mocks.appCommonStore.isElevated = false
    mocks.appCommonStore.nativeSupport.nativeInput.available = false
    mocks.appCommonStore.nativeSupport.nativeInput.availableOnCurrentPlatform = true
    mocks.appCommonStore.nativeSupport.nativeInput.requiresElevation = true
    mocks.info.mockReset()
    mocks.warning.mockReset()
  })

  test('shows one temporary info notification per elevated renderer lifecycle', () => {
    mocks.appCommonStore.isElevated = true
    mocks.appCommonStore.nativeSupport.nativeInput.available = true
    const setup = createElevatedStartupNotificationSetup()

    setup()
    setup()

    expect(mocks.info).toHaveBeenCalledTimes(1)
    expect(mocks.info.mock.calls[0][0].duration).toBeGreaterThan(0)
    expect(mocks.warning).not.toHaveBeenCalled()
  })

  test('shows one persistent warning when native input initialization failed', () => {
    mocks.appCommonStore.isElevated = true
    const setup = createElevatedStartupNotificationSetup()

    setup()
    setup()

    expect(mocks.warning).toHaveBeenCalledTimes(1)
    expect(mocks.warning.mock.calls[0][0].duration).toBe(0)
    expect(mocks.info).not.toHaveBeenCalled()
  })

  test('does not show the notification without elevation', () => {
    const setup = createElevatedStartupNotificationSetup()

    setup()

    expect(mocks.info).not.toHaveBeenCalled()
    expect(mocks.warning).not.toHaveBeenCalled()
  })
})
