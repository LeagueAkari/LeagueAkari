import { readSgpMatchHistoryQueryFixture } from '@shared/test-fixtures/api'
import type { Game } from '@shared/types/league-client/match-history'
import type { SgpGameSummaryLol } from '@shared/types/sgp/match-history'

import type { LcuGameSummary, SgpGameSummary } from '../../../wrapper'

export function getOnlySgpGame(name: string): SgpGameSummaryLol {
  const { games } = readSgpMatchHistoryQueryFixture(name)

  if (games.length !== 1) {
    throw new Error(`Expected fixture ${name} to contain exactly 1 SGP game, got ${games.length}`)
  }

  return games[0]
}

export function wrapSgpSummary(game: SgpGameSummaryLol): SgpGameSummary {
  return {
    gameId: game.json.gameId,
    source: 'sgp',
    data: game
  }
}

export function wrapLcuGame(game: Game): LcuGameSummary {
  return {
    gameId: game.gameId,
    source: 'lcu',
    data: game
  }
}
