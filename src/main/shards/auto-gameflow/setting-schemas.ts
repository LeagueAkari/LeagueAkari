import {
  type AutoPositionPreferenceRule,
  type AutoPositionPreferences,
  LOBBY_POSITION_PREFERENCE_VALUES
} from '@shared/shards/auto-gameflow'
import { z } from 'zod'

const lobbyPositionPreferenceSchema = z.enum(LOBBY_POSITION_PREFERENCE_VALUES)

const autoPositionPreferenceRuleSchema: z.ZodType<AutoPositionPreferenceRule> = z.object({
  enabled: z.boolean(),
  firstPreference: lobbyPositionPreferenceSchema,
  secondPreference: lobbyPositionPreferenceSchema
})

export const autoPositionPreferencesSchema: z.ZodType<AutoPositionPreferences> = z.object({
  rankedSolo: autoPositionPreferenceRuleSchema,
  rankedFlex: autoPositionPreferenceRuleSchema,
  normalDraft: autoPositionPreferenceRuleSchema
})
