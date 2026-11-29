import { createDefaultOngoingGamePanelPlayerCardTagSettings } from '@shared/shards/ongoing-game/settings'
import type { SavedInfo } from '@shared/shards/saved-player'
import { describe, expect, it } from 'vitest'
import { computed, isVNode } from 'vue'

import { PLAYER_CARD_TAGS } from './tags'
import type { PlayerCardTagContext } from './types'
import { usePlayerCardTags } from './use-tags'

const createContext = (overrides: Partial<PlayerCardTagContext> = {}): PlayerCardTagContext =>
  ({
    puuid: 'player-1',
    selfPuuid: 'player-2',
    settings: createDefaultOngoingGamePanelPlayerCardTagSettings(),
    analysis: null,
    summoners: {},
    savedInfo: null,
    premadeTeamId: undefined,
    positionAssignment: undefined,
    spells: undefined,
    cachedGames: {},
    isStandaloneOngoingGameWindow: false,
    locale: 'zh-CN',
    t: ((key: string) => key) as PlayerCardTagContext['t'],
    masked: (text: string) => text,
    navigateToSummonerByPuuid: () => {},
    previewEncounteredGame: () => {},
    ...overrides
  }) as PlayerCardTagContext

const createSavedInfo = (overrides: Partial<SavedInfo> = {}): SavedInfo => ({
  puuid: 'player-1',
  selfPuuid: 'player-2',
  region: 'NA',
  rsoPlatformId: 'NA1',
  tag: null,
  updateAt: new Date(0),
  lastMetAt: null,
  tags: [],
  encounteredGames: {
    data: [],
    page: 1,
    pageSize: 5,
    total: 0
  },
  ...overrides
})

describe('PLAYER_CARD_TAGS', () => {
  it('keeps tag ids unique', () => {
    const ids = PLAYER_CARD_TAGS.map((tag) => tag.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('uses null render results as the single gate for user settings and runtime conditions', () => {
    const selfTag = PLAYER_CARD_TAGS.find((tag) => tag.id === 'self')
    expect(selfTag).toBeDefined()

    const enabledContext = createContext({ selfPuuid: 'player-1' })
    const rendered = selfTag!.render(enabledContext)
    expect(rendered).not.toBeNull()
    expect(isVNode(rendered!.label)).toBe(true)
    expect(rendered!.popover).toBeUndefined()

    const disabledContext = createContext({
      selfPuuid: 'player-1',
      settings: {
        ...createDefaultOngoingGamePanelPlayerCardTagSettings(),
        showSelfTag: false
      }
    })

    expect(selfTag!.render(disabledContext)).toBeNull()
  })

  it('filters null tags and keeps display-only tags popover-free', () => {
    const tags = usePlayerCardTags(computed(() => createContext({ selfPuuid: 'player-1' })))

    expect(tags.value).toHaveLength(1)
    expect(tags.value[0].id).toBe('self')
    expect(tags.value[0].popover).toBeUndefined()
  })

  it('renders tagged tag as hover-only in standalone ongoing-game window', () => {
    const taggedTag = PLAYER_CARD_TAGS.find((tag) => tag.id === 'tagged')
    expect(taggedTag).toBeDefined()

    const rendered = taggedTag!.render(
      createContext({
        isStandaloneOngoingGameWindow: true,
        savedInfo: createSavedInfo({
          tags: [
            {
              markedBySelf: true,
              puuid: 'player-1',
              selfPuuid: 'player-2',
              region: 'NA',
              rsoPlatformId: 'NA1',
              tag: 'careful',
              updateAt: new Date(0),
              lastMetAt: null
            }
          ]
        })
      } as Partial<PlayerCardTagContext>)
    )

    expect(rendered?.label.props?.onClick).toBeUndefined()
    expect(rendered?.popover?.keepAliveOnHover).toBe(true)
    expect(rendered?.popover?.scrollable).toBe(true)
  })
})
