import { z } from 'zod'

import { PURCHASE_STRATEGIES } from './plan'

export const PRESET_SCHEMA_VERSION = 1
const PRESET_FILE_TYPE = 'league-akari-champion-purchase-preset'

const presetSchema = z.object({
  name: z.string().trim().min(1),
  championIds: z.array(z.int().positive()).transform((ids) => [...new Set(ids)]),
  budget: z.int().nonnegative().nullable(),
  skipFree: z.boolean(),
  strategy: z.enum(PURCHASE_STRATEGIES).default('in-order')
})

export const preferencesSchema = z.object({
  schemaVersion: z.literal(PRESET_SCHEMA_VERSION),
  presets: z.array(presetSchema),
  lastPreset: z.string().nullable()
})

const presetFileSchema = z.object({
  type: z.literal(PRESET_FILE_TYPE),
  schemaVersion: z.int(),
  data: z.unknown()
})

export type PurchasePreset = z.infer<typeof presetSchema>
export type PresetSelection = z.infer<typeof preferencesSchema>

export class UnsupportedPresetVersion extends Error {
  constructor(readonly version: number) {
    super(`Unsupported champion purchase preset schema version: ${version}`)
  }
}

export function serializePreset(data: PurchasePreset) {
  return JSON.stringify(
    { type: PRESET_FILE_TYPE, schemaVersion: PRESET_SCHEMA_VERSION, data },
    null,
    2
  )
}

export function importPreset(text: string, existing: PurchasePreset[]) {
  const file = presetFileSchema.parse(JSON.parse(text))
  if (file.schemaVersion !== PRESET_SCHEMA_VERSION) {
    throw new UnsupportedPresetVersion(file.schemaVersion)
  }

  const entry = presetSchema.parse(file.data)
  const names = new Set(existing.map(({ name }) => name))

  let name = entry.name
  for (let index = 2; names.has(name); index++) {
    name = `${entry.name} (${index})`
  }

  return { ...entry, name }
}
