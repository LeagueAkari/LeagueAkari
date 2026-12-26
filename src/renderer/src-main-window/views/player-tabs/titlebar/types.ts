export interface PlayerTabStripItem {
  id: string
  gameName?: string
  tagLine?: string
  profileIconId?: number
  championId?: number | null
  serverLabel?: string
  loading?: boolean
}
