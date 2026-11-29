import { readLcuMatchHistoryGameFixture } from '@shared/test-fixtures/api'
import { expect, it } from 'vitest'

import { toBasicInfo } from '../../match-history/match-basic'
import { toParticipants } from '../../match-history/participants'
import { getOnlySgpGame, wrapLcuGame, wrapSgpSummary } from './test-utils/fixtures'

it.each([
  { queue: 420, teams: 2 },
  { queue: 1750, teams: 6 }
])('resolves the same players and teams from LCU and SGP in queue $queue', ({ queue, teams }) => {
  const fixture = `q_${queue}`
  const game = getOnlySgpGame(fixture)
  const summaries = [wrapLcuGame(readLcuMatchHistoryGameFixture(fixture)), wrapSgpSummary(game)]

  for (const summary of summaries) {
    const basic = toBasicInfo(summary)
    const players = toParticipants(summary, basic)

    expect(basic.queueId).toBe(queue)
    expect(players).toHaveLength(game.json.participants.length)
    expect(new Set(players.map((player) => player.teamIdentifier)).size).toBe(teams)

    for (const { participantId, puuid, championId, teamId, playerSubteamId } of game.json
      .participants) {
      expect(players.find((player) => player.participantId === participantId)).toMatchObject({
        puuid,
        championId,
        teamIdentifier: teams === 2 ? `TEAM-${teamId}` : `CHERRY-${playerSubteamId}`
      })
    }
  }
})
