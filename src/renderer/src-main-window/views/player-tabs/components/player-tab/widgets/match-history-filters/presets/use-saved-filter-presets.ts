import { useInstance } from '@renderer-shared/shards'
import { SettingUtilsRenderer } from '@renderer-shared/shards/setting-utils'
import { Ref, readonly, ref, shallowRef } from 'vue'

import { PLAYER_TABS_RENDERER_NAMESPACE } from '@main-window/shards/player-tabs/context'

import { MatchHistoryFilterState, hasPredicate } from '../filter-state'
import {
  SAVED_ADVANCED_FILTER_PRESETS_KEY,
  SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT,
  SAVED_ADVANCED_FILTER_PRESET_VERSION,
  SavedAdvancedFilterPreset,
  normalizePresetName,
  normalizeSavedFilterPresets,
  serializeFilterStateForPreset
} from './saved-filter-presets'

export type SaveFilterPresetInput = {
  name: string
  state: MatchHistoryFilterState
  currentPuuid?: string
  bindCurrentTabPlayer?: boolean
}

export type OverwriteFilterPresetInput = {
  name?: string
  state: MatchHistoryFilterState
  currentPuuid?: string
  bindCurrentTabPlayer?: boolean
}

export type SavedFilterPresetsManagerOptions = {
  now?: () => number
  createId?: () => string
}

export type SavedFilterPresetsManager = {
  presets: Readonly<Ref<SavedAdvancedFilterPreset[]>>
  isLoading: Readonly<Ref<boolean>>
  isLoaded: Readonly<Ref<boolean>>
  load: (options?: { force?: boolean }) => Promise<SavedAdvancedFilterPreset[]>
  createPreset: (input: SaveFilterPresetInput) => Promise<SavedAdvancedFilterPreset>
  overwritePreset: (
    id: string,
    input: OverwriteFilterPresetInput
  ) => Promise<SavedAdvancedFilterPreset | null>
  renamePreset: (id: string, name: string) => Promise<SavedAdvancedFilterPreset | null>
  deletePreset: (id: string) => Promise<boolean>
}

type SettingUtilsStorage = Pick<SettingUtilsRenderer, 'get' | 'set'>

const managerCache = new WeakMap<SettingUtilsStorage, SavedFilterPresetsManager>()

export function createSavedFilterPresetsManager(
  settingUtils: SettingUtilsStorage,
  options: SavedFilterPresetsManagerOptions = {}
): SavedFilterPresetsManager {
  const now = options.now ?? (() => Date.now())
  const createId = options.createId ?? (() => crypto.randomUUID())

  const presets = shallowRef<SavedAdvancedFilterPreset[]>([])
  const isLoading = ref(false)
  const isLoaded = ref(false)

  let inFlightLoad: Promise<SavedAdvancedFilterPreset[]> | null = null

  const persist = async (nextPresets: SavedAdvancedFilterPreset[]) => {
    await settingUtils.set(
      PLAYER_TABS_RENDERER_NAMESPACE,
      SAVED_ADVANCED_FILTER_PRESETS_KEY,
      nextPresets
    )
    presets.value = nextPresets
  }

  const load = async (loadOptions: { force?: boolean } = {}) => {
    const { force = false } = loadOptions

    if (isLoaded.value && !force) {
      return presets.value
    }

    if (inFlightLoad && !force) {
      return inFlightLoad
    }

    isLoading.value = true

    const request = settingUtils
      .get(PLAYER_TABS_RENDERER_NAMESPACE, SAVED_ADVANCED_FILTER_PRESETS_KEY, [])
      .then((raw) => {
        const normalized = normalizeSavedFilterPresets(raw)
        presets.value = normalized
        isLoaded.value = true
        return normalized
      })
      .finally(() => {
        if (inFlightLoad === request) {
          inFlightLoad = null
          isLoading.value = false
        }
      })

    inFlightLoad = request

    return request
  }

  const createPreset = async (input: SaveFilterPresetInput) => {
    await load()

    const name = normalizePresetName(input.name)

    if (!name) {
      throw new Error('Preset name cannot be empty')
    }

    if (!hasPredicate(input.state)) {
      throw new Error('Filter state must contain at least one condition')
    }

    if (presets.value.length >= SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT) {
      throw new Error('Saved filter presets limit reached')
    }

    const timestamp = now()
    const preset: SavedAdvancedFilterPreset = {
      version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
      id: createId(),
      name,
      state: serializeFilterStateForPreset(input.state, {
        currentPuuid: input.currentPuuid,
        bindCurrentTabPlayer: input.bindCurrentTabPlayer
      }),
      createdAt: timestamp,
      updatedAt: timestamp
    }

    const nextPresets = [preset, ...presets.value]
    await persist(nextPresets)

    return preset
  }

  const overwritePreset = async (id: string, input: OverwriteFilterPresetInput) => {
    await load()

    const index = presets.value.findIndex((item) => item.id === id)

    if (index === -1) {
      return null
    }

    if (!hasPredicate(input.state)) {
      throw new Error('Filter state must contain at least one condition')
    }

    const existing = presets.value[index]
    const nextName = input.name !== undefined ? normalizePresetName(input.name) : existing.name

    if (!nextName) {
      throw new Error('Preset name cannot be empty')
    }

    const updated: SavedAdvancedFilterPreset = {
      ...existing,
      name: nextName,
      state: serializeFilterStateForPreset(input.state, {
        currentPuuid: input.currentPuuid,
        bindCurrentTabPlayer: input.bindCurrentTabPlayer
      }),
      updatedAt: now()
    }

    const nextPresets = presets.value.map((item) => (item.id === id ? updated : item))
    await persist(nextPresets)

    return updated
  }

  const renamePreset = async (id: string, name: string) => {
    await load()

    const index = presets.value.findIndex((item) => item.id === id)

    if (index === -1) {
      return null
    }

    const normalizedName = normalizePresetName(name)

    if (!normalizedName) {
      throw new Error('Preset name cannot be empty')
    }

    const updated: SavedAdvancedFilterPreset = {
      ...presets.value[index],
      name: normalizedName,
      updatedAt: now()
    }

    const nextPresets = presets.value.map((item) => (item.id === id ? updated : item))
    await persist(nextPresets)

    return updated
  }

  const deletePreset = async (id: string) => {
    await load()

    const nextPresets = presets.value.filter((item) => item.id !== id)

    if (nextPresets.length === presets.value.length) {
      return false
    }

    await persist(nextPresets)

    return true
  }

  return {
    presets: readonly(presets) as Readonly<Ref<SavedAdvancedFilterPreset[]>>,
    isLoading: readonly(isLoading),
    isLoaded: readonly(isLoaded),
    load,
    createPreset,
    overwritePreset,
    renamePreset,
    deletePreset
  }
}

export function useSavedFilterPresets(): SavedFilterPresetsManager {
  const settingUtils = useInstance(SettingUtilsRenderer)
  const cached = managerCache.get(settingUtils)

  if (cached) {
    return cached
  }

  const manager = createSavedFilterPresetsManager(settingUtils)
  managerCache.set(settingUtils, manager)

  return manager
}
