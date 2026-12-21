import { z } from 'zod'

export type AutoHonorStrategy =
  | 'prefer-lobby-member'
  | 'only-lobby-member'
  | 'all-member'
  | 'opt-out'
  | 'all-member-including-opponent'

export type AutoMatchmakingStrategy = 'never' | 'fixed-duration' | 'estimated-duration'

export const LOBBY_POSITION_PREFERENCE_VALUES = [
  'TOP',
  'JUNGLE',
  'MIDDLE',
  'BOTTOM',
  'UTILITY',
  'FILL'
] as const

export type LobbyPositionPreference = (typeof LOBBY_POSITION_PREFERENCE_VALUES)[number]

export type LobbyWirePositionPreference = LobbyPositionPreference | 'UNSELECTED'

export const LOBBY_POSITION_PREFERENCE_QUEUE_KEYS = [
  'rankedSolo',
  'rankedFlex',
  'normalDraft'
] as const

export type LobbyPositionPreferenceQueueKey = (typeof LOBBY_POSITION_PREFERENCE_QUEUE_KEYS)[number]

export const LOBBY_POSITION_PREFERENCE_QUEUE_IDS: Record<LobbyPositionPreferenceQueueKey, number> =
  {
    rankedSolo: 420,
    rankedFlex: 440,
    normalDraft: 400
  }

export interface AutoPositionPreferenceRule {
  enabled: boolean
  firstPreference: LobbyPositionPreference
  secondPreference: LobbyPositionPreference
}

export type AutoPositionPreferences = Record<
  LobbyPositionPreferenceQueueKey,
  AutoPositionPreferenceRule
>

export const autoPositionPreferenceUpdateSchema = z.discriminatedUnion('field', [
  z.object({
    queueKey: z.enum(LOBBY_POSITION_PREFERENCE_QUEUE_KEYS),
    field: z.literal('enabled'),
    value: z.boolean()
  }),
  z.object({
    queueKey: z.enum(LOBBY_POSITION_PREFERENCE_QUEUE_KEYS),
    field: z.enum(['firstPreference', 'secondPreference']),
    value: z.enum(LOBBY_POSITION_PREFERENCE_VALUES)
  })
])

export type AutoPositionPreferenceUpdate = z.infer<typeof autoPositionPreferenceUpdateSchema>

export interface LobbyPositionPreferencePayload {
  firstPreference: LobbyWirePositionPreference
  secondPreference: LobbyWirePositionPreference
}

export function createDefaultAutoPositionPreferences(): AutoPositionPreferences {
  return {
    rankedSolo: {
      enabled: true,
      firstPreference: 'FILL',
      secondPreference: 'FILL'
    },
    rankedFlex: {
      enabled: true,
      firstPreference: 'FILL',
      secondPreference: 'FILL'
    },
    normalDraft: {
      enabled: false,
      firstPreference: 'FILL',
      secondPreference: 'FILL'
    }
  }
}

export function resolveLobbyPositionPreferenceQueueKey(
  queueId: number
): LobbyPositionPreferenceQueueKey | null {
  switch (queueId) {
    case LOBBY_POSITION_PREFERENCE_QUEUE_IDS.rankedSolo:
      return 'rankedSolo'
    case LOBBY_POSITION_PREFERENCE_QUEUE_IDS.rankedFlex:
      return 'rankedFlex'
    case LOBBY_POSITION_PREFERENCE_QUEUE_IDS.normalDraft:
      return 'normalDraft'
    default:
      return null
  }
}

export function resolveLobbyPositionPreferencePayload(
  rule: Pick<AutoPositionPreferenceRule, 'firstPreference' | 'secondPreference'>
): LobbyPositionPreferencePayload | null {
  if (rule.firstPreference === 'FILL') {
    return {
      firstPreference: 'FILL',
      secondPreference: 'UNSELECTED'
    }
  }

  if (rule.firstPreference === rule.secondPreference) {
    return null
  }

  return {
    firstPreference: rule.firstPreference,
    secondPreference: rule.secondPreference
  }
}

export function updateAutoPositionPreferencePair(
  current: AutoPositionPreferenceRule,
  field: 'firstPreference' | 'secondPreference',
  nextValue: LobbyPositionPreference
): AutoPositionPreferenceRule {
  if (field === 'firstPreference') {
    if (nextValue === 'FILL') {
      return {
        ...current,
        firstPreference: 'FILL'
      }
    }

    if (nextValue === current.secondPreference) {
      return {
        ...current,
        firstPreference: nextValue,
        secondPreference: current.firstPreference === nextValue ? 'FILL' : current.firstPreference
      }
    }

    return {
      ...current,
      firstPreference: nextValue
    }
  }

  if (current.firstPreference !== 'FILL' && nextValue === current.firstPreference) {
    return {
      ...current,
      firstPreference: current.secondPreference === nextValue ? 'FILL' : current.secondPreference,
      secondPreference: nextValue
    }
  }

  return {
    ...current,
    secondPreference: nextValue
  }
}
