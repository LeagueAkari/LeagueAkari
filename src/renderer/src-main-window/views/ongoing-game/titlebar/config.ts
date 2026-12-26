import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useOngoingGameStore } from '@renderer-shared/shards/ongoing-game/store'

import type { TitlebarOptions } from '@main-window/components/titlebar/context'

export function getOngoingGameTitlebarState() {
  const client = useLeagueClientStore()
  const game = useOngoingGameStore()
  const available = game.queryStage.phase !== 'unavailable'
  const waitingForTeams =
    client.champSelect.session?.isSpectating &&
    !Object.values(game.teams).some((team) => team.length > 0)

  return { available, visible: available && !waitingForTeams }
}

export function getOngoingGameTitlebarConfig(): TitlebarOptions {
  const { available, visible } = getOngoingGameTitlebarState()

  return { bottomDivider: available, endSeparator: visible ? 'divider' : 'gap' }
}
