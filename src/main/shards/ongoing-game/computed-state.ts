import { EMPTY_PUUID } from '@shared/constants/common'
import {
  AdditionalResult,
  DraftOptions,
  OngoingGamePositionAssignment,
  QueryStage,
  QueryStageDraft
} from '@shared/shards/ongoing-game'
import { parseSelectedRole } from '@shared/utils/ranked'

import { LeagueClientData } from '../league-client/lc-state'
import type { ChampSelectHandoffSnapshot } from './champ-select-handoff'
import { collectVisibleChampSelectMembers } from './champ-select-members'
import { memberMerge } from './member-merge'

type OngoingGameSettingsLike = {
  enabled: boolean
  queryInLobbyPhase: boolean
}

export type PositionAssignments = Record<string, OngoingGamePositionAssignment>

export function getDraftQueryStage(draft: DraftOptions): QueryStageDraft {
  return {
    phase: 'draft',
    gameInfo: {
      queueId: draft.queueId,
      queueType: draft.gameModeKind === 'cherry' ? 'CHERRY' : 'CLASSIC'
    }
  }
}

export function getDraftTeams(draft: DraftOptions) {
  return draft.teams
}

export function getDraftChampionSelections(draft: DraftOptions) {
  return draft.championSelections
}

export function getDraftPositionAssignments(draft: DraftOptions): PositionAssignments {
  if (!draft.positions) {
    return {}
  }

  return Object.fromEntries(
    Object.entries(draft.positions).map(([puuid, assignment]) => [
      puuid,
      {
        position: assignment.selected.toUpperCase(),
        role: null,
        isAutofilled: false
      }
    ])
  )
}

export function getLiveChampionSelections(args: {
  data: LeagueClientData
  queryStage: QueryStage
  additional: AdditionalResult
  deobfuscationEnabled: boolean
  champSelectHandoffSnapshot?: ChampSelectHandoffSnapshot | null
}) {
  const { data, queryStage, additional, deobfuscationEnabled, champSelectHandoffSnapshot } = args

  if (queryStage.phase === 'champ-select') {
    return getChampSelectChampionSelections(data, deobfuscationEnabled)
  }

  if (queryStage.phase === 'in-game') {
    const selections = getInGameChampionSelections(data, additional)
    mergeChampSelectHandoffChampionSelections(
      selections,
      getUsableChampSelectHandoffSnapshot(
        queryStage,
        deobfuscationEnabled,
        champSelectHandoffSnapshot
      )
    )

    return selections
  }

  return {}
}

function getChampSelectChampionSelections(data: LeagueClientData, deobfuscationEnabled: boolean) {
  const session = data.champSelect.session

  if (!session) {
    return {}
  }

  const selections: Record<string, number> = {}
  for (const member of collectVisibleChampSelectMembers(session, deobfuscationEnabled)) {
    selections[member.puuid] = member.championId
  }

  return selections
}

function getInGameChampionSelections(data: LeagueClientData, additional: AdditionalResult) {
  if (!data.gameflow.session) {
    return {}
  }

  const selections: Record<string, number> = {}
  data.gameflow.session.gameData.playerChampionSelections.forEach((member) => {
    if (member.puuid && member.puuid !== EMPTY_PUUID) {
      selections[member.puuid] = member.championId
    }
  })

  data.gameflow.session.gameData.teamOne.forEach((member) => {
    if (member.championId) {
      selections[member.puuid] = member.championId
    }
  })

  data.gameflow.session.gameData.teamTwo.forEach((member) => {
    if (member.championId) {
      selections[member.puuid] = member.championId
    }
  })

  Object.assign(selections, additional.selections)
  return selections
}

export function getLivePositionAssignments(args: {
  data: LeagueClientData
  queryStage: QueryStage
  additional: AdditionalResult
  deobfuscationEnabled: boolean
  champSelectHandoffSnapshot?: ChampSelectHandoffSnapshot | null
}): PositionAssignments {
  const { data, queryStage, additional, deobfuscationEnabled, champSelectHandoffSnapshot } = args

  if (queryStage.phase === 'champ-select') {
    return getChampSelectPositionAssignments(data, deobfuscationEnabled)
  }

  if (queryStage.phase === 'in-game') {
    const assignments = getInGamePositionAssignments(data, additional)
    mergeChampSelectHandoffPositionAssignments(
      assignments,
      getUsableChampSelectHandoffSnapshot(
        queryStage,
        deobfuscationEnabled,
        champSelectHandoffSnapshot
      )
    )

    return assignments
  }

  return {}
}

function getChampSelectPositionAssignments(
  data: LeagueClientData,
  deobfuscationEnabled: boolean
): PositionAssignments {
  const session = data.champSelect.session

  if (!session) {
    return {}
  }

  const assignments: PositionAssignments = {}
  for (const member of collectVisibleChampSelectMembers(session, deobfuscationEnabled)) {
    assignments[member.puuid] = {
      position: member.position,
      role: null,
      isAutofilled: member.isAutofilled
    }
  }

  return assignments
}

function getInGamePositionAssignments(
  data: LeagueClientData,
  additional: AdditionalResult
): PositionAssignments {
  if (!data.gameflow.session) {
    return {}
  }

  const assignments: PositionAssignments = {}
  data.gameflow.session.gameData.teamOne.forEach((member) => {
    if (member.puuid && member.puuid !== EMPTY_PUUID) {
      assignments[member.puuid] = getInGameMemberPositionAssignment(member)
    }
  })

  data.gameflow.session.gameData.teamTwo.forEach((member) => {
    if (member.puuid && member.puuid !== EMPTY_PUUID) {
      assignments[member.puuid] = getInGameMemberPositionAssignment(member)
    }
  })

  Object.assign(assignments, additional.positions)
  return assignments
}

function getInGameMemberPositionAssignment(member: {
  selectedPosition: string
  selectedRole: string
}): OngoingGamePositionAssignment {
  const role = parseSelectedRole(member.selectedRole)

  return {
    position: member.selectedPosition,
    role,
    isAutofilled: role.assignmentReason === 'AUTOFILL'
  }
}

export function getLiveTeams(args: {
  data: LeagueClientData
  settings: OngoingGameSettingsLike
  queryStage: QueryStage
  additional: AdditionalResult
  deobfuscationEnabled: boolean
  champSelectHandoffSnapshot?: ChampSelectHandoffSnapshot | null
}) {
  const {
    data,
    settings,
    queryStage,
    additional,
    deobfuscationEnabled,
    champSelectHandoffSnapshot
  } = args

  if (queryStage.phase === 'champ-select') {
    return getChampSelectTeams(data, queryStage, deobfuscationEnabled)
  }

  if (queryStage.phase === 'in-game') {
    const teams = getInGameTeams(data, queryStage, additional)
    mergeChampSelectHandoffTeams(
      teams,
      queryStage,
      getUsableChampSelectHandoffSnapshot(
        queryStage,
        deobfuscationEnabled,
        champSelectHandoffSnapshot
      )
    )

    return teams
  }

  if (settings.queryInLobbyPhase && data.lobby.lobby) {
    return getLobbyTeams(data)
  }

  return {}
}

function getChampSelectTeams(
  data: LeagueClientData,
  queryStage: Extract<QueryStage, { phase: 'champ-select' }>,
  deobfuscationEnabled: boolean
) {
  const session = data.champSelect.session

  if (!session) {
    return {}
  }

  const members = collectVisibleChampSelectMembers(session, deobfuscationEnabled)

  if (queryStage.gameInfo.queueType === 'CHERRY') {
    return {
      'TEAM-ALL': members.map((member) => member.puuid)
    }
  }

  const teams: Record<string, string[]> = {}
  for (const member of members) {
    const { teamIdentifier, puuid } = member
    teams[teamIdentifier] ??= []
    teams[teamIdentifier].push(puuid)
  }

  return teams
}

function getInGameTeams(
  data: LeagueClientData,
  queryStage: Extract<QueryStage, { phase: 'in-game' }>,
  additional: AdditionalResult
) {
  if (!data.gameflow.session || data.gameflow.session.phase === 'GameStart') {
    return {}
  }

  if (queryStage.gameInfo.queueType === 'CHERRY') {
    const realPlayers = data.gameflow.session.gameData.playerChampionSelections.map((c) => c.puuid)

    return {
      'TEAM-ALL': [
        ...data.gameflow.session.gameData.teamOne,
        ...data.gameflow.session.gameData.teamTwo
      ]
        .filter((member) => member.puuid && member.puuid !== EMPTY_PUUID)
        .filter((member) => realPlayers.includes(member.puuid))
        .map((member) => member.puuid)
    }
  }

  const teams: Record<string, string[]> = {
    'TEAM-100': [],
    'TEAM-200': []
  }

  data.gameflow.session.gameData.teamOne
    .filter((member) => member.puuid && member.puuid !== EMPTY_PUUID)
    .forEach((member) => teams['TEAM-100'].push(member.puuid))

  data.gameflow.session.gameData.teamTwo
    .filter((member) => member.puuid && member.puuid !== EMPTY_PUUID)
    .forEach((member) => teams['TEAM-200'].push(member.puuid))

  for (const [teamIdentifier, members] of Object.entries(additional.teams)) {
    teams[teamIdentifier] = teams[teamIdentifier]
      ? memberMerge(teams[teamIdentifier], members)
      : members
  }

  return teams
}

function getLobbyTeams(data: LeagueClientData) {
  const lobby = data.lobby.lobby
  const seen = new Set<string>()
  const members: string[] = []

  const addMember = (member?: { puuid?: string; isBot?: boolean }) => {
    if (!member || member.isBot || !member.puuid || member.puuid === EMPTY_PUUID) {
      return
    }

    if (seen.has(member.puuid)) {
      return
    }

    seen.add(member.puuid)
    members.push(member.puuid)
  }

  lobby?.members?.forEach(addMember)

  if (lobby?.gameConfig?.isCustom) {
    lobby.gameConfig.customTeam100?.forEach(addMember)
    lobby.gameConfig.customTeam200?.forEach(addMember)
    lobby.gameConfig.customSpectators?.forEach(addMember)
  }

  return { LOBBY: members }
}

function getUsableChampSelectHandoffSnapshot(
  queryStage: QueryStage,
  deobfuscationEnabled: boolean,
  snapshot?: ChampSelectHandoffSnapshot | null
) {
  if (!deobfuscationEnabled || queryStage.phase !== 'in-game' || !snapshot) {
    return null
  }

  return snapshot.gameId === queryStage.gameInfo.gameId ? snapshot : null
}

function mergeChampSelectHandoffChampionSelections(
  selections: Record<string, number>,
  snapshot: ChampSelectHandoffSnapshot | null
) {
  if (!snapshot) {
    return
  }

  for (const [puuid, player] of Object.entries(snapshot.players)) {
    selections[puuid] ??= player.championId
  }
}

function mergeChampSelectHandoffPositionAssignments(
  assignments: PositionAssignments,
  snapshot: ChampSelectHandoffSnapshot | null
) {
  if (!snapshot) {
    return
  }

  for (const [puuid, player] of Object.entries(snapshot.players)) {
    assignments[puuid] ??= {
      position: player.position || 'NONE',
      role: null,
      isAutofilled: false
    }
  }
}

function mergeChampSelectHandoffTeams(
  teams: Record<string, string[]>,
  queryStage: Extract<QueryStage, { phase: 'in-game' }>,
  snapshot: ChampSelectHandoffSnapshot | null
) {
  if (!snapshot) {
    return
  }

  const existingMembers = new Set(Object.values(teams).flat())

  if (queryStage.gameInfo.queueType === 'CHERRY') {
    const members = Object.keys(snapshot.players).filter((puuid) => !existingMembers.has(puuid))
    if (members.length) {
      teams['TEAM-ALL'] = memberMerge(teams['TEAM-ALL'] ?? [], members)
    }

    return
  }

  for (const [teamIdentifier, members] of Object.entries(snapshot.teams)) {
    const missingMembers = members.filter(
      (puuid) => snapshot.players[puuid] && !existingMembers.has(puuid)
    )

    if (!missingMembers.length) {
      continue
    }

    teams[teamIdentifier] = teams[teamIdentifier]
      ? memberMerge(teams[teamIdentifier], missingMembers)
      : missingMembers

    missingMembers.forEach((puuid) => existingMembers.add(puuid))
  }
}

export function getLiveQueryStage(args: {
  data: LeagueClientData
  settings: OngoingGameSettingsLike
}): QueryStage {
  const { data, settings } = args

  if (!settings.enabled) {
    return getUnavailableQueryStage()
  }

  if (data.gameflow.session?.phase === 'ChampSelect' && data.champSelect.session) {
    return getGameflowQueryStage(data, 'champ-select')
  }

  if (isInGamePhase(data.gameflow.session?.phase)) {
    return getGameflowQueryStage(data, 'in-game')
  }

  if (settings.queryInLobbyPhase && data.lobby.lobby) {
    return {
      phase: 'lobby',
      gameInfo: {
        queueId: data.lobby.lobby.gameConfig.queueId,
        queueType: data.lobby.lobby.gameConfig.gameMode
      }
    }
  }

  return getUnavailableQueryStage()
}

function getUnavailableQueryStage(): QueryStage {
  return {
    phase: 'unavailable',
    gameInfo: null
  }
}

function isInGamePhase(phase?: string) {
  return (
    phase === 'GameStart' ||
    phase === 'InProgress' ||
    phase === 'WaitingForStats' ||
    phase === 'PreEndOfGame' ||
    phase === 'EndOfGame' ||
    phase === 'Reconnect'
  )
}

function getGameflowQueryStage(
  data: LeagueClientData,
  phase: 'champ-select' | 'in-game'
): QueryStage {
  return {
    phase,
    gameInfo: {
      queueId: data.gameflow.session!.gameData.queue.id,
      queueType: data.gameflow.session!.gameData.queue.type,
      gameId: data.gameflow.session!.gameData.gameId,
      gameMode: data.gameflow.session!.gameData.queue.gameMode
    }
  }
}

export function getLiveTeamParticipantGroups(args: {
  data: LeagueClientData
  additional: AdditionalResult
}) {
  const { data, additional } = args

  if (!data.gameflow.session) {
    return {}
  }

  const groups = getGameflowTeamParticipantGroups(data)
  mergeAdditionalTeamParticipantGroups(groups, additional)

  return groups
}

function getGameflowTeamParticipantGroups(data: LeagueClientData) {
  const groups: Record<string, string[]> = {}

  for (const member of [
    ...data.gameflow.session!.gameData.teamOne,
    ...data.gameflow.session!.gameData.teamTwo
  ]) {
    if (!member.teamParticipantId) {
      continue
    }

    groups[member.teamParticipantId] ??= []
    groups[member.teamParticipantId].push(member.puuid)
  }

  return groups
}

function mergeAdditionalTeamParticipantGroups(
  groups: Record<string, string[]>,
  additional: AdditionalResult
) {
  for (const [puuid, teamParticipantId] of Object.entries(additional.teamParticipantGroups)) {
    groups[teamParticipantId] ??= []

    if (!groups[teamParticipantId].includes(puuid)) {
      groups[teamParticipantId].push(puuid)
    }
  }
}
