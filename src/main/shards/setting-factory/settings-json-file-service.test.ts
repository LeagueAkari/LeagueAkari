import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { StorageMain } from '../storage'
import type { SettingFactoryMainContext } from './context'
import { SettingsJsonFileService, filterPortableSettings } from './settings-json-file-service'

vi.mock('electron', () => ({
  app: {
    getPath: () => os.tmpdir()
  }
}))

vi.mock('node:original-fs', async () => {
  const actualFs = await vi.importActual<typeof import('node:fs')>('node:fs')
  return {
    ...actualFs,
    default: actualFs
  }
})

describe('SettingsJsonFileService', () => {
  const tempDirs: string[] = []

  afterEach(async () => {
    while (tempDirs.length) {
      const dir = tempDirs.pop()!
      await fs.rm(dir, { recursive: true, force: true })
    }
  })

  it('filters out non-portable transient session keys', () => {
    const items = [
      { key: 'league-client-main/autoConnect', value: true },
      { key: 'league-client-main/lastConnectedClient', value: { pid: 1234, authToken: 'secret' } },
      { key: 'auto-gameflow-main/autoAcceptEnabled', value: true }
    ]

    expect(filterPortableSettings(items)).toEqual([
      { key: 'league-client-main/autoConnect', value: true },
      { key: 'auto-gameflow-main/autoAcceptEnabled', value: true }
    ])
  })

  it('excludes lastConnectedClient when exporting and importing settings JSON', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'akari-settings-test-'))
    tempDirs.push(tempDir)

    const exportPath = path.join(tempDir, 'exported.json')
    const importPath = path.join(tempDir, 'imported.json')

    const find = vi.fn().mockResolvedValue([
      { key: 'league-client-main/autoConnect', value: true },
      { key: 'league-client-main/lastConnectedClient', value: { pid: 1001, authToken: 'token' } }
    ])
    const save = vi.fn().mockResolvedValue(undefined)
    const restart = vi.fn()

    const context = {
      storage: {
        dataSource: {
          manager: {
            find,
            save
          }
        }
      },
      shared: {
        global: {
          restart
        }
      }
    } as unknown as SettingFactoryMainContext

    const service = new SettingsJsonFileService(context)

    await service.writeSettingsToJsonFile(exportPath)
    const exported = JSON.parse(await fs.readFile(exportPath, 'utf-8'))

    expect(exported.data).toEqual([{ key: 'league-client-main/autoConnect', value: true }])

    await fs.writeFile(
      importPath,
      JSON.stringify({
        databaseVersion: StorageMain.LEAGUE_AKARI_DB_CURRENT_VERSION,
        type: 'league-akari-settings',
        data: [
          { key: 'league-client-main/autoConnect', value: true },
          {
            key: 'league-client-main/lastConnectedClient',
            value: { pid: 9999, authToken: 'stale-token' }
          }
        ]
      }),
      'utf-8'
    )

    await service.readSettingsFromJsonFile(importPath)

    expect(save).toHaveBeenCalledTimes(1)
    expect(save.mock.calls[0][1]).toEqual([{ key: 'league-client-main/autoConnect', value: true }])
    expect(restart).toHaveBeenCalledTimes(1)
  })
})
