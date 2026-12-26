import { describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'

import { createShoppingList } from './plan'
import {
  type PresetSelection,
  UnsupportedPresetVersion,
  preferencesSchema,
  serializePreset
} from './presets'
import { usePurchasePresets } from './usePurchasePresets'

function createStorage() {
  let data = preferencesSchema.parse({
    schemaVersion: 1,
    presets: [
      { name: 'A', championIds: [15, 16], budget: 450, skipFree: true },
      { name: 'B', championIds: [17], budget: 225, skipFree: false }
    ],
    lastPreset: 'A'
  })

  const persist = vi.fn(async (selection: PresetSelection) => {
    data = structuredClone(selection)
    return true
  })

  const open = () => {
    const list = reactive(createShoppingList())
    const editor = usePurchasePresets(list, persist)
    editor.restore(preferencesSchema.parse(data))

    return { list, editor }
  }

  return { open, persist }
}

describe('champion purchase presets', () => {
  it('remembers the selected preset and only restores explicitly saved edits', async () => {
    const { open } = createStorage()
    const { list, editor } = open()

    await editor.select('B')

    list.budget = 450
    list.budget = 225
    expect(editor.dirty).toBe(true)

    list.championIds = [21, 17]
    expect(open().list.championIds).toEqual([17])

    await editor.save()
    expect(editor.dirty).toBe(false)

    const restored = open()
    expect(restored.editor.current?.name).toBe('B')
    expect(restored.list.championIds).toEqual([21, 17])
    expect(restored.list.budget).toBe(225)
  })

  it('only saves free champion preferences with the edited preset', async () => {
    const { open, persist } = createStorage()
    const { list, editor } = open()

    list.skipFree = false

    expect(editor.dirty).toBe(true)
    expect(persist).not.toHaveBeenCalled()
    expect(open().list.skipFree).toBe(true)

    await editor.select('B')
    expect(list.skipFree).toBe(false)
    expect(editor.dirty).toBe(false)

    await editor.select('A')
    expect(list.skipFree).toBe(true)

    list.skipFree = false
    await editor.save()
    expect(open().list.skipFree).toBe(false)

    await editor.create('C')
    expect(list.skipFree).toBe(true)

    await editor.select('A')
    expect(list.skipFree).toBe(false)
  })

  it('defaults to list order and keeps the strategy with its preset across saves and imports', async () => {
    const { open } = createStorage()
    const { list, editor } = open()

    expect(list.strategy).toBe('in-order')
    list.strategy = 'max-count'
    expect(editor.dirty).toBe(true)

    await editor.save()
    expect(open().list.strategy).toBe('max-count')
    const file = serializePreset(editor.current!)

    await editor.select(null)
    expect(list.strategy).toBe('in-order')
    await editor.addFromFile(file)
    expect(list.strategy).toBe('max-count')

    await editor.create('C')
    expect(list.strategy).toBe('in-order')
  })

  it('imports a single preset without replacing the current draft or overwriting a name', async () => {
    const { open } = createStorage()
    const { list, editor } = open()
    list.budget = 500

    const preset = {
      ...createShoppingList(),
      name: 'A',
      championIds: [2, 999, 1],
      budget: 0,
      skipFree: false
    }
    const file = serializePreset(preset)

    expect(JSON.parse(file)).toEqual({
      type: 'league-akari-champion-purchase-preset',
      schemaVersion: 1,
      data: preset
    })

    await editor.addFromFile(file)
    expect(editor.dirty).toBe(true)
    expect(list.budget).toBe(500)

    const restored = open()
    expect(restored.list.budget).toBe(450)

    await restored.editor.select('A (2)')
    expect(restored.editor.current).toEqual({ ...preset, name: 'A (2)' })
  })

  it('rejects unrelated or unsupported files before writing or replacing a draft', () => {
    const { open, persist } = createStorage()
    const { list, editor } = open()
    list.budget = 500

    const file = JSON.parse(serializePreset(editor.current!))

    expect(() => editor.addFromFile(JSON.stringify({ ...file, schemaVersion: 2 }))).toThrow(
      UnsupportedPresetVersion
    )
    expect(() =>
      editor.addFromFile(JSON.stringify({ ...file, type: 'league-akari-settings' }))
    ).toThrow()
    expect(() => editor.addFromFile(JSON.stringify(file.data))).toThrow()

    expect(persist).not.toHaveBeenCalled()
    expect(editor.dirty).toBe(true)
    expect(list.budget).toBe(500)
  })

  it('remembers no selection without saving any temporary edits', async () => {
    const { open } = createStorage()
    const { list, editor } = open()
    await editor.select(null)

    list.championIds = [19]
    list.budget = 900
    list.skipFree = false

    await editor.save()
    expect(editor.dirty).toBe(false)
    expect(open().list).toEqual(createShoppingList())

    await editor.select('B')
    await editor.select(null)

    expect(list.championIds).toEqual([])
    expect(list.budget).toBeNull()
    expect(list.skipFree).toBe(true)
  })

  it('saves the temporary list as a named preset while New starts blank', async () => {
    const { open } = createStorage()
    const { list, editor } = open()
    await editor.select(null)

    list.championIds = [22, 15, 17]
    list.budget = 900
    list.skipFree = false

    await editor.saveAs('C')

    expect(editor.dirty).toBe(false)
    expect(open().editor.current).toEqual({
      ...createShoppingList(),
      name: 'C',
      championIds: [22, 15, 17],
      budget: 900,
      skipFree: false
    })

    await editor.create('D')
    expect(list).toEqual(createShoppingList())

    await editor.select('C')
    expect(list).toEqual({
      ...createShoppingList(),
      championIds: [22, 15, 17],
      budget: 900,
      skipFree: false
    })
  })

  it('keeps the unsaved draft when a write fails', async () => {
    const { open, persist } = createStorage()
    const { list, editor } = open()
    list.championIds = [16, 15]
    persist.mockResolvedValueOnce(false)

    await editor.save()

    expect(editor.dirty).toBe(true)
    expect(list.championIds).toEqual([16, 15])
    expect(open().list.championIds).toEqual([15, 16])
  })
})
