import { describe, expect, it, vi } from 'vitest'

import { PLAYER_TABS_RENDERER_NAMESPACE } from '@main-window/shards/player-tabs/context'

import { createEmptyState } from '../filter-state'
import { createCleanMatchSamplesPreset, createStrongSelfPerformancePreset } from './filter-presets'
import {
  CURRENT_TAB_PLAYER_PLACEHOLDER,
  SAVED_ADVANCED_FILTER_PRESETS_KEY,
  SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT,
  SAVED_ADVANCED_FILTER_PRESET_VERSION,
  SavedAdvancedFilterPreset
} from './saved-filter-presets'
import { createSavedFilterPresetsManager } from './use-saved-filter-presets'

function createStorageMock(initialValue: unknown = []) {
  let stored = initialValue

  const get = vi.fn(async (_namespace: string, _key: string, defaultValue?: unknown) => {
    return stored ?? defaultValue
  })

  const set = vi.fn(async (_namespace: string, _key: string, value: unknown) => {
    stored = value
  })

  return {
    storage: { get, set },
    get,
    set,
    readStored: () => stored
  }
}

describe('use-saved-filter-presets', () => {
  it('loads and caches presets, deduplicating concurrent requests and supporting force reload', async () => {
    const existing: SavedAdvancedFilterPreset = {
      version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
      id: 'existing-1',
      name: 'Clean Games',
      state: createCleanMatchSamplesPreset(),
      createdAt: 100,
      updatedAt: 100
    }
    const { storage, get } = createStorageMock([existing])
    const manager = createSavedFilterPresetsManager(storage)

    const [first, second] = await Promise.all([manager.load(), manager.load()])
    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith(
      PLAYER_TABS_RENDERER_NAMESPACE,
      SAVED_ADVANCED_FILTER_PRESETS_KEY,
      []
    )
    expect(first).toHaveLength(1)
    expect(second).toHaveLength(1)
    expect(manager.presets.value[0].id).toBe('existing-1')

    await manager.load()
    expect(get).toHaveBeenCalledTimes(1)

    await manager.load({ force: true })
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('creates, overwrites, renames, and deletes presets with persistence', async () => {
    let clock = 1000
    let seq = 1
    const { storage, set } = createStorageMock([])
    const manager = createSavedFilterPresetsManager(storage, {
      now: () => (clock += 10),
      createId: () => `preset-${seq++}`
    })

    const created = await manager.createPreset({
      name: '  Carry Check  ',
      state: createStrongSelfPerformancePreset('puuid-a'),
      currentPuuid: 'puuid-a',
      bindCurrentTabPlayer: true
    })

    expect(created.id).toBe('preset-1')
    expect(created.name).toBe('Carry Check')
    expect(created.state.nodeMap['preset-strong-self-performance-player'].args[0]).toEqual({
      kind: 'param',
      value: CURRENT_TAB_PLAYER_PLACEHOLDER
    })
    expect(manager.presets.value).toHaveLength(1)
    expect(set).toHaveBeenCalledTimes(1)

    const overwritten = await manager.overwritePreset('preset-1', {
      state: createCleanMatchSamplesPreset()
    })

    expect(overwritten?.name).toBe('Carry Check')
    expect(overwritten?.updatedAt).toBeGreaterThan(created.updatedAt)
    expect(overwritten?.state.nodeMap['preset-clean-match-samples-root-and']).toBeDefined()

    const renamed = await manager.renamePreset('preset-1', 'Clean Ranked')
    expect(renamed?.name).toBe('Clean Ranked')
    expect(manager.presets.value[0].name).toBe('Clean Ranked')

    expect(await manager.renamePreset('missing-id', 'Nope')).toBeNull()
    expect(
      await manager.overwritePreset('missing-id', { state: createCleanMatchSamplesPreset() })
    ).toBeNull()

    const deletedMissing = await manager.deletePreset('missing-id')
    expect(deletedMissing).toBe(false)

    const deleted = await manager.deletePreset('preset-1')
    expect(deleted).toBe(true)
    expect(manager.presets.value).toHaveLength(0)
  })

  it('rejects invalid inputs, enforces max limit, and keeps in-memory state on persist failure', async () => {
    const cleanState = createCleanMatchSamplesPreset()
    const { storage, set } = createStorageMock([])
    const manager = createSavedFilterPresetsManager(storage)

    await expect(manager.createPreset({ name: '   ', state: cleanState })).rejects.toThrow(
      'Preset name cannot be empty'
    )

    await expect(
      manager.createPreset({ name: 'Empty', state: createEmptyState() })
    ).rejects.toThrow('Filter state must contain at least one condition')

    set.mockRejectedValueOnce(new Error('disk full'))
    await expect(manager.createPreset({ name: 'Fails', state: cleanState })).rejects.toThrow(
      'disk full'
    )
    expect(manager.presets.value).toHaveLength(0)

    const fullList = Array.from({ length: SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT }, (_, i) => ({
      version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
      id: `id-${i}`,
      name: `Preset ${i}`,
      state: cleanState,
      createdAt: i,
      updatedAt: i
    }))
    const fullMock = createStorageMock(fullList)
    const fullManager = createSavedFilterPresetsManager(fullMock.storage)

    await expect(fullManager.createPreset({ name: 'Overflow', state: cleanState })).rejects.toThrow(
      'Saved filter presets limit reached'
    )
  })
})
