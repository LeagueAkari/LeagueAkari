import type { SgpGameSummary } from '@shared/data-adapter/wrapper'
import { describe, expect, it } from 'vitest'

import { toPredicate } from '../widgets/match-history-filters/filter-state'
import {
  createInitParamCollectFilterState,
  createInitParamCollectSettings
} from './match-history-init-param-collect'

function createGame({
  gameType = 'MATCHED_GAME',
  gameMode = 'CLASSIC',
  endOfGameResult = 'GameComplete',
  gameEndedInEarlySurrender = false,
  puuid = 'puuid-1',
  championId = 103,
  teamPosition = 'JUNGLE'
} = {}) {
  return {
    source: 'sgp',
    gameId: 1,
    data: {
      json: {
        gameType,
        gameMode,
        endOfGameResult,
        participants: [{ puuid, championId, teamPosition, gameEndedInEarlySurrender }],
        teams: []
      }
    }
  } as unknown as SgpGameSummary
}

describe('createInitParamCollectFilterState', () => {
  it('collects completed matchmade games on the selected champion for the current player', () => {
    const state = createInitParamCollectFilterState({ collectByChampionId: 103 }, 'puuid-1')!
    const matches = toPredicate(state)

    expect(matches(createGame())).toBe(true)
    expect(matches(createGame({ gameMode: 'KIWI' }))).toBe(true)
    expect(matches(createGame({ championId: 64 }))).toBe(false)
    expect(matches(createGame({ puuid: 'another-player' }))).toBe(false)
  })

  it.each([
    ['aborts', { endOfGameResult: 'Abort_Unexpected' }],
    ['remakes', { gameEndedInEarlySurrender: true }],
    ['practice games', { gameMode: 'PRACTICETOOL' }],
    ['custom games', { gameType: 'CUSTOM_GAME' }]
  ] as const)('excludes %s when collecting by champion', (_, game) => {
    const state = createInitParamCollectFilterState({ collectByChampionId: 103 }, 'puuid-1')!

    expect(toPredicate(state)(createGame(game))).toBe(false)
  })

  it('keeps position-only collection independent of champion exclusions', () => {
    const state = createInitParamCollectFilterState({ collectByPosition: 'JUNGLE' }, 'puuid-1')!
    const matches = toPredicate(state)

    expect(matches(createGame({ gameType: 'CUSTOM_GAME' }))).toBe(true)
    expect(matches(createGame({ teamPosition: 'TOP' }))).toBe(false)
  })

  it('also applies champion exclusions when a position is specified', () => {
    const state = createInitParamCollectFilterState(
      { collectByChampionId: 103, collectByPosition: 'JUNGLE' },
      'puuid-1'
    )!
    const matches = toPredicate(state)

    expect(matches(createGame())).toBe(true)
    expect(matches(createGame({ championId: 64 }))).toBe(false)
    expect(matches(createGame({ teamPosition: 'TOP' }))).toBe(false)
    expect(matches(createGame({ gameEndedInEarlySurrender: true }))).toBe(false)
  })

  it('creates default collection settings', () => {
    expect(createInitParamCollectSettings({ collectByChampionId: 103 })).toEqual({
      countPerIteration: 20,
      expectedCount: 20,
      maxIteration: 10
    })
  })

  it('creates collection settings from the expected count', () => {
    expect(
      createInitParamCollectSettings({
        collectByChampionId: 103,
        expectedCount: 80
      })
    ).toEqual({
      countPerIteration: 20,
      expectedCount: 80,
      maxIteration: 40
    })
  })

  it('caps init-param collection scans to 1000 matches', () => {
    expect(
      createInitParamCollectSettings({
        collectByChampionId: 103,
        expectedCount: 200
      })
    ).toEqual({
      countPerIteration: 20,
      expectedCount: 200,
      maxIteration: 50
    })
  })

  it('caps init-param collection target count to 1000 matches', () => {
    expect(
      createInitParamCollectSettings({
        collectByChampionId: 103,
        expectedCount: 2000
      })
    ).toEqual({
      countPerIteration: 20,
      expectedCount: 1000,
      maxIteration: 50
    })
  })
})
