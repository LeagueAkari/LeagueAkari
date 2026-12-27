import type { ChampionRunesConfig, SummonerSpellsConfig } from '.'

export const GAME_MODE_TYPE_MAP: Record<string, string> = {
  CLASSIC: 'normal',
  ARAM: 'aram',
  URF: 'urf',
  NEXUSBLITZ: 'nexusblitz',
  ULTBOOK: 'ultbook'
}

export function resolveChampionPresetKey(
  presets: Record<string, ChampionRunesConfig | SummonerSpellsConfig | null> | undefined,
  gameMode: string,
  queueType: string,
  position: string
) {
  if (gameMode === 'CLASSIC') {
    if (queueType.startsWith('RANKED_')) {
      const positionKey = `ranked-${position}`
      return presets?.[positionKey] ? positionKey : 'ranked-default'
    }

    return 'normal'
  }

  return GAME_MODE_TYPE_MAP[gameMode] ?? null
}
