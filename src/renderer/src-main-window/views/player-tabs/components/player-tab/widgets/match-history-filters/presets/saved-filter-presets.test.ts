import { describe, expect, it } from 'vitest'

import { nodeArg, paramArg } from '../combinator-nodes'
import {
  MatchHistoryFilterState,
  ROOT_ID,
  STATE_VERSION,
  SimpleSummonerResult,
  createEmptyState,
  toPredicate
} from '../filter-state'
import { createStrongSelfPerformancePreset } from './filter-presets'
import {
  CURRENT_TAB_PLAYER_PLACEHOLDER,
  SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT,
  SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH,
  SAVED_ADVANCED_FILTER_PRESET_VERSION,
  hasCurrentTabPlayerReference,
  hasDynamicCurrentTabPlayerPlaceholder,
  materializePresetFilterState,
  normalizePresetName,
  normalizeSavedFilterPresets,
  serializeFilterStateForPreset
} from './saved-filter-presets'

function createSummoner(puuid: string, gameName: string): SimpleSummonerResult {
  return {
    puuid,
    profileIconId: 1,
    gameName,
    tagLine: '0001'
  }
}

function createSampleStateWithPlayers(): MatchHistoryFilterState {
  return {
    version: STATE_VERSION,
    rootId: ROOT_ID,
    nodeMap: {
      [ROOT_ID]: {
        id: ROOT_ID,
        type: 'game',
        args: [nodeArg('root-and')],
        parentId: null
      },
      'root-and': {
        id: 'root-and',
        type: 'and',
        args: [
          nodeArg('self-player') as { kind: 'node'; value: string },
          nodeArg('self-enemies') as { kind: 'node'; value: string },
          nodeArg('friend-has-player') as { kind: 'node'; value: string }
        ],
        parentId: ROOT_ID,
        argDeleteStrategy: 'remove-from-array'
      },
      'self-player': {
        id: 'self-player',
        type: 'player',
        args: [paramArg('puuid-a'), nodeArg('self-win')],
        parentId: 'root-and'
      },
      'self-win': {
        id: 'self-win',
        type: 'isWin',
        args: [],
        parentId: 'self-player'
      },
      'self-enemies': {
        id: 'self-enemies',
        type: 'enemies',
        args: [paramArg('puuid-a'), nodeArg('enemy-anyone')],
        parentId: 'root-and'
      },
      'enemy-anyone': {
        id: 'enemy-anyone',
        type: 'anyone',
        args: [nodeArg('enemy-champ')],
        parentId: 'self-enemies'
      },
      'enemy-champ': {
        id: 'enemy-champ',
        type: 'isChampion',
        args: [paramArg(126)],
        parentId: 'enemy-anyone'
      },
      'friend-has-player': {
        id: 'friend-has-player',
        type: 'hasPlayer',
        args: [paramArg('puuid-friend')],
        parentId: 'root-and'
      },
      'orphan-node': {
        id: 'orphan-node',
        type: 'isRemake',
        args: [],
        parentId: 'missing-parent'
      }
    },
    cachedSummoners: {
      'puuid-a': createSummoner('puuid-a', 'Alpha'),
      'puuid-friend': createSummoner('puuid-friend', 'Friend'),
      'puuid-stale': createSummoner('puuid-stale', 'Stale')
    }
  }
}

describe('saved-filter-presets', () => {
  it('detects references to the current tab player and dynamic placeholders', () => {
    const state = createSampleStateWithPlayers()

    expect(hasCurrentTabPlayerReference(state, 'puuid-a')).toBe(true)
    expect(hasCurrentTabPlayerReference(state, 'puuid-friend')).toBe(false)
    expect(hasDynamicCurrentTabPlayerPlaceholder(state)).toBe(false)

    const serialized = serializeFilterStateForPreset(state, {
      currentPuuid: 'puuid-a',
      bindCurrentTabPlayer: true
    })

    expect(hasDynamicCurrentTabPlayerPlaceholder(serialized)).toBe(true)
    expect(hasCurrentTabPlayerReference(serialized, 'puuid-a')).toBe(false)
  })

  it('prunes unreachable nodes and unrelated cached summoners while rebinding current player', () => {
    const state = createSampleStateWithPlayers()

    const serialized = serializeFilterStateForPreset(state, {
      currentPuuid: 'puuid-a',
      bindCurrentTabPlayer: true
    })

    expect(serialized.nodeMap['orphan-node']).toBeUndefined()
    expect(serialized.nodeMap['self-player'].args[0]).toEqual(
      paramArg(CURRENT_TAB_PLAYER_PLACEHOLDER)
    )
    expect(serialized.nodeMap['self-enemies'].args[0]).toEqual(
      paramArg(CURRENT_TAB_PLAYER_PLACEHOLDER)
    )
    expect(serialized.nodeMap['friend-has-player'].args[0]).toEqual(paramArg('puuid-friend'))
    expect(Object.keys(serialized.cachedSummoners)).toEqual(['puuid-friend'])

    const materialized = materializePresetFilterState(serialized, {
      currentPuuid: 'puuid-b',
      cachedSummoners: {
        'puuid-b': createSummoner('puuid-b', 'Beta'),
        'puuid-friend': createSummoner('puuid-friend', 'FriendRenamed')
      }
    })

    expect(materialized.nodeMap['self-player'].args[0]).toEqual(paramArg('puuid-b'))
    expect(materialized.nodeMap['self-enemies'].args[0]).toEqual(paramArg('puuid-b'))
    expect(materialized.nodeMap['friend-has-player'].args[0]).toEqual(paramArg('puuid-friend'))
    expect(materialized.cachedSummoners['puuid-b'].gameName).toBe('Beta')
    expect(materialized.cachedSummoners['puuid-friend'].gameName).toBe('FriendRenamed')

    // Mutating materialized state must not mutate the saved preset state.
    materialized.nodeMap['self-player'].args[0] = paramArg('puuid-mutated')
    expect(serialized.nodeMap['self-player'].args[0]).toEqual(
      paramArg(CURRENT_TAB_PLAYER_PLACEHOLDER)
    )
  })

  it('keeps concrete currentPuuid when bindCurrentTabPlayer is false', () => {
    const state = createSampleStateWithPlayers()

    const serialized = serializeFilterStateForPreset(state, {
      currentPuuid: 'puuid-a',
      bindCurrentTabPlayer: false
    })

    expect(serialized.nodeMap['self-player'].args[0]).toEqual(paramArg('puuid-a'))
    expect(hasDynamicCurrentTabPlayerPlaceholder(serialized)).toBe(false)
    expect(Object.keys(serialized.cachedSummoners).sort()).toEqual(['puuid-a', 'puuid-friend'])
  })

  it('compiles a rebound preset into a valid predicate for another tab player', () => {
    const fromPlayerA = createStrongSelfPerformancePreset('puuid-a')
    const saved = serializeFilterStateForPreset(fromPlayerA, {
      currentPuuid: 'puuid-a',
      bindCurrentTabPlayer: true
    })
    const appliedToPlayerB = materializePresetFilterState(saved, {
      currentPuuid: 'puuid-b'
    })

    const predicate = toPredicate(appliedToPlayerB)
    expect(typeof predicate).toBe('function')
    expect(appliedToPlayerB.nodeMap['preset-strong-self-performance-player'].args[0]).toEqual(
      paramArg('puuid-b')
    )
  })

  it('normalizes persisted presets and discards corrupted, empty, duplicate, or excess entries', () => {
    const validState = createSampleStateWithPlayers()
    const brokenRefState: MatchHistoryFilterState = {
      version: STATE_VERSION,
      rootId: ROOT_ID,
      nodeMap: {
        [ROOT_ID]: {
          id: ROOT_ID,
          type: 'game',
          args: [nodeArg('does-not-exist')],
          parentId: null
        }
      },
      cachedSummoners: {}
    }

    const longName = 'a'.repeat(SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH + 15)
    expect(normalizePresetName(`  ${longName}  `).length).toBe(
      SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH
    )

    const normalized = normalizeSavedFilterPresets([
      null,
      'invalid',
      { version: 999, id: 'bad-ver', name: 'Bad', state: validState },
      {
        version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
        id: 'empty-name',
        name: '   ',
        state: validState
      },
      {
        version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
        id: 'empty-predicate',
        name: 'Empty',
        state: createEmptyState()
      },
      {
        version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
        id: 'broken-ref',
        name: 'Broken',
        state: brokenRefState
      },
      {
        version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
        id: 'preset-1',
        name: `  ${longName}  `,
        state: validState,
        createdAt: 100,
        updatedAt: 200
      },
      {
        version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
        id: 'preset-1',
        name: 'Duplicate',
        state: validState,
        createdAt: 300,
        updatedAt: 400
      }
    ])

    expect(normalized).toHaveLength(1)
    expect(normalized[0].id).toBe('preset-1')
    expect(normalized[0].name.length).toBe(SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH)
    expect(normalized[0].state.nodeMap['orphan-node']).toBeUndefined()

    const tooMany = Array.from(
      { length: SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT + 10 },
      (_, i) => ({
        version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
        id: `id-${i}`,
        name: `Preset ${i}`,
        state: validState,
        createdAt: i,
        updatedAt: i
      })
    )

    expect(normalizeSavedFilterPresets(tooMany)).toHaveLength(
      SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT
    )
  })
})
