import { gtimgUrl, isGtimgUrl } from '@shared/shards/extra-assets'
import { expect, it, onTestFinished, vi } from 'vitest'
import { effectScope } from 'vue'

import { createStorybookAkariResourceProvider } from './storybook'

vi.mock('@renderer-shared/i18n', () => ({ i18next: { t: (key: string) => key } }))

it('loads champion resources in Storybook without requesting GTIMG', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if (String(url).endsWith('/champion-summary.json')) {
      return Response.json([{ id: 103, name: '九尾妖狐', alias: 'Ahri' }])
    }

    return Response.json(String(url).endsWith('/perkstyles.json') ? { styles: [] } : [])
  })

  const scope = effectScope()
  onTestFinished(() => {
    scope.stop()
    fetch.mockRestore()
  })

  const resources = scope.run(() =>
    createStorybookAkariResourceProvider({ locale: 'zh-CN', colorMode: 'dark' })
  )!

  await vi.waitFor(() => expect(resources.champions.name(103)).toBe('九尾妖狐'))
  expect(resources.champions.searchKeywords(103)).toContain('Ahri')
  expect(fetch.mock.calls.some(([url]) => isGtimgUrl(String(url)))).toBe(false)
  expect(resources.assets.resolve(gtimgUrl.championIcon('Ahri'))).toBeNull()
})
