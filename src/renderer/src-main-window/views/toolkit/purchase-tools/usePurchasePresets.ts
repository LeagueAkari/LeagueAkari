import { reactive, ref, shallowRef, watch } from 'vue'

import { type ShoppingList, createShoppingList } from './plan'
import {
  PRESET_SCHEMA_VERSION,
  type PresetSelection,
  type PurchasePreset,
  importPreset
} from './presets'

export type PurchasePresetEditor = ReturnType<typeof usePurchasePresets>

export function usePurchasePresets(
  list: ShoppingList,
  persist?: (selection: PresetSelection) => Promise<boolean>
) {
  const presets = shallowRef<PurchasePreset[]>([])
  const current = shallowRef<PurchasePreset | null>(null)
  const dirty = ref(false)
  const saving = ref(false)

  const apply = (preset: PurchasePreset | null) => {
    current.value = preset

    const source = preset ?? createShoppingList()
    list.championIds = [...source.championIds]
    list.budget = source.budget
    list.skipFree = source.skipFree
    list.strategy = source.strategy

    dirty.value = false
  }

  const restore = ({ presets: saved, lastPreset }: PresetSelection) => {
    presets.value = saved
    apply(saved.find((entry) => entry.name === lastPreset) ?? null)
  }

  const snapshot = (name: string): PurchasePreset => ({
    name,
    championIds: [...list.championIds],
    budget: list.budget,
    skipFree: list.skipFree,
    strategy: list.strategy
  })

  const commit = async (next: PurchasePreset[], selected: PurchasePreset | null) => {
    if (saving.value) {
      return false
    }

    saving.value = true

    try {
      if (persist) {
        const saved = await persist({
          schemaVersion: PRESET_SCHEMA_VERSION,
          presets: next,
          lastPreset: selected?.name ?? null
        })

        if (!saved) {
          return false
        }
      }

      presets.value = next
      if (current.value !== selected) {
        apply(selected)
      }

      return true
    } finally {
      saving.value = false
    }
  }

  const select = (name: string | null) => {
    const selected = presets.value.find((entry) => entry.name === name)

    return commit(presets.value, selected ?? null)
  }

  const add = (preset: PurchasePreset) => commit([...presets.value, preset], preset)

  const create = (name: string) => add({ name, ...createShoppingList() })

  const saveAs = (name: string) => add(snapshot(name))

  const save = async () => {
    const active = current.value
    if (!active) {
      return
    }

    const updated = snapshot(active.name)
    const next = presets.value.map((entry) => (entry === active ? updated : entry))

    await commit(next, updated)
  }

  const remove = () => {
    const next = presets.value.filter((entry) => entry !== current.value)

    return commit(next, null)
  }

  const addFromFile = (text: string) => {
    const added = importPreset(text, presets.value)
    const isEmptyDraft =
      !current.value &&
      !list.championIds.length &&
      list.budget === null &&
      list.skipFree &&
      list.strategy === 'in-order'

    return commit([...presets.value, added], isEmptyDraft ? added : current.value)
  }

  watch(
    list,
    () => {
      if (current.value) {
        dirty.value = true
      }
    },
    { flush: 'sync' }
  )

  return reactive({
    presets,
    current,
    dirty,
    saving,

    restore,
    select,
    create,
    saveAs,
    save,
    remove,
    addFromFile
  })
}
