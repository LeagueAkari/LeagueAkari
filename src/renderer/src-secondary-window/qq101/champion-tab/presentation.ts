import type {
  MayhemView,
  Qq101DetailSectionKey,
  Qq101DetailView,
  Qq101Section
} from '@secondary-window/shards/champion-data/qq101/types'

import { formatCount } from '../format'

export type EntityKind = 'champion' | 'item' | 'perk' | 'spell' | 'augment'

export type DetailCell =
  | { kind: 'text'; text: string }
  | { kind: 'abilities'; values: string[] }
  | { kind: 'position'; value: string }
  | { kind: 'tier'; value: number }
  | { kind: 'stage'; value: number }
  | { kind: 'entities'; entity: EntityKind; ids: number[] }

export interface DetailTable {
  title: string
  itemBuilds?: boolean
  columns: string[]
  rows: DetailCell[][]
}

export interface DetailPanel {
  key: Qq101DetailSectionKey
  state: Qq101Section<unknown>
  tables: DetailTable[]
  chart?: DetailChart
}

export interface DetailChart {
  kind: 'line' | 'bar'
  axis: 'patch' | 'duration'
  points: { label: string; winRate: number | null; rank?: number | null }[]
}

function text(value: string | number | null): DetailCell {
  return {
    kind: 'text',
    text: value === null ? '—' : String(value)
  }
}

function position(value: string): DetailCell {
  return { kind: 'position', value }
}

function tier(value: number): DetailCell {
  return { kind: 'tier', value }
}

function entities(entity: EntityKind, ids: number[]): DetailCell {
  return { kind: 'entities', entity, ids }
}

function lift(value: number) {
  return text(`${value > 0 ? '+' : ''}${(value * 100).toFixed(2)}%`)
}

function percent(value: number | null) {
  return text(value === null ? null : `${(value * 100).toFixed(2)}%`)
}

function ability(values: (number | string)[]): DetailCell {
  return {
    kind: 'abilities',
    values: values.map((v) =>
      typeof v === 'number' ? ({ 1: 'Q', 2: 'W', 3: 'E', 4: 'R' }[v] ?? `#${v}`) : v
    )
  }
}

function table(title: string, columns: string[], rows: DetailCell[][] = []): DetailTable {
  return { title, columns, rows }
}

function rates(row: { pickRate: number | null; winRate: number | null }) {
  return [percent(row.pickRate), percent(row.winRate)]
}

function itemTable(
  title: string,
  rows: { itemIds: number[]; pickRate: number | null; winRate: number | null }[] = []
): DetailTable {
  return {
    title,
    itemBuilds: true,
    columns: ['items', 'pickRate', 'winRate'],
    rows: rows.map((r) => [entities('item', r.itemIds), ...rates(r)])
  }
}

interface PanelFilters {
  quality: string
  relation: 'allies' | 'counters' | 'countered'
  gain: 'positive' | 'negative' | 'all'
}

export function detailPanels(view: Qq101DetailView, filters: PanelFilters): DetailPanel[] {
  if (view.mode === 'ranked') {
    return riftPanels(view)
  }

  switch (view.kind) {
    case 'champion':
      return championPanels(view.sections, filters)
    case 'augment':
      return augmentPanels(view.sections, filters.gain)
    case 'item':
      return itemPanels(view.sections)
  }
}

function panel<T>(
  key: Qq101DetailSectionKey,
  state: Qq101Section<T>,
  project: (data?: T) => DetailTable[]
): DetailPanel {
  return {
    key,
    state,
    tables: project(state.status === 'ready' ? state.data : undefined)
  }
}

function chartPanel<T>(
  key: 'trend' | 'durations',
  state: Qq101Section<T>,
  project: (data: T) => DetailChart
): DetailPanel {
  return {
    key,
    state,
    tables: [],
    chart: state.status === 'ready' ? project(state.data) : undefined
  }
}

function itemPanels(sections: Extract<MayhemView, { kind: 'item' }>['sections']): DetailPanel[] {
  return [
    panel('itemHeroes', sections.itemHeroes, (data) => [
      table(
        'heroes',
        ['champion', 'games', 'pickRate', 'winRate'],
        data?.map((row) => [
          entities('champion', [row.championId]),
          text(formatCount(row.games)),
          ...rates(row)
        ])
      )
    ])
  ]
}

function augmentPanels(
  sections: Extract<MayhemView, { kind: 'augment' }>['sections'],
  gain: PanelFilters['gain']
): DetailPanel[] {
  return [
    panel('augmentHeroes', sections.augmentHeroes, (data) => {
      let rows = data
      if (gain === 'positive') {
        rows = data?.filter((row) => row.lift > 0)
      } else if (gain === 'negative') {
        rows = data?.filter((row) => row.lift < 0).sort((a, b) => a.lift - b.lift)
      }

      return [
        table(
          'heroes',
          ['champion', 'games', 'lift', 'winRate'],
          rows?.map((row) => [
            entities('champion', [row.championId]),
            text(formatCount(row.games)),
            lift(row.lift),
            percent(row.winRate)
          ])
        )
      ]
    }),

    panel('timing', sections.timing, (data) => [
      table(
        'timing',
        ['stage', 'grade', 'pickRate', 'winRate'],
        data?.map((row) => [{ kind: 'stage', value: row.stage }, text(row.grade), ...rates(row)])
      )
    ]),
    ...(['relatives', 'confront'] as const).map((key) =>
      panel(key, sections[key], (data) => [
        table(
          key,
          ['augment', 'games', 'lift', 'winRate'],
          data?.map((row) => [
            entities('augment', [row.augmentId]),
            text(formatCount(row.games)),
            lift(row.lift),
            percent(row.winRate)
          ])
        )
      ])
    )
  ]
}

function championPanels(
  sections: Extract<MayhemView, { kind: 'champion' }>['sections'],
  { quality, relation }: PanelFilters
): DetailPanel[] {
  return [
    panel('heroAugments', sections.heroAugments, (data) => [
      table(
        'augments',
        ['augment', 'grade', 'lift', 'winRate'],
        data
          ?.filter((row) => quality === 'all' || row.rarity === quality)
          .map((row) => [
            entities('augment', [row.augmentId]),
            text(row.grade),
            lift(row.lift),
            percent(row.winRate)
          ])
      )
    ]),

    panel('combos', sections.combos, (data) =>
      (['core', 'boots'] as const).map((key) =>
        itemTable(
          key,
          data?.[key].map((row) => ({ ...row, itemIds: row.ids }))
        )
      )
    ),

    panel('heroItems', sections.heroItems, (data) => [
      itemTable(
        'items',
        data?.map((row) => ({ ...row, itemIds: [row.itemId] }))
      )
    ]),

    panel('weapons', sections.weapons, (data) => [
      table(
        'weapons',
        ['items', 'pickRate', 'winRate'],
        data?.map((row) => [entities('item', [row.itemId]), ...rates(row)])
      )
    ]),

    panel('spells', sections.spells, (data) => [
      table(
        'summonerSpells',
        ['spells', 'games', 'pickRate', 'winRate'],
        data?.map((row) => [
          entities('spell', row.ids),
          text(formatCount(row.games)),
          ...rates(row)
        ])
      )
    ]),

    panel('relations', sections.relations, (data) => [
      table(
        'relations',
        ['champion', 'games', 'lift', 'winRate'],
        data?.[relation].map((row) => [
          entities('champion', [row.championId]),
          text(formatCount(row.games)),
          lift(row.lift),
          percent(row.winRate)
        ])
      )
    ])
  ]
}

function riftPanels(view: Extract<Qq101DetailView, { mode: 'ranked' }>): DetailPanel[] {
  const { sections } = view
  const panels: DetailPanel[] = [
    panel('positions', sections.positions, (d) => [
      table(
        'positions',
        ['position', 'share', 'winRate', 'pickRate', 'banRate'],
        d?.positions.map((r) => [
          position(r.position),
          percent(r.share),
          percent(r.winRate),
          percent(r.pickRate),
          percent(r.banRate)
        ])
      )
    ]),
    { key: 'runes', state: sections.runes, tables: [] },
    panel('summonerSpells', sections.summonerSpells, (d) => [
      table(
        'summonerSpells',
        ['spells', 'pickRate', 'winRate'],
        d?.recommendations.map((r) => [entities('spell', r.summonerSpellIds), ...rates(r)])
      )
    ]),
    panel('skillOrder', sections.skillOrder, (d) => [
      table(
        'skillOrder',
        ['priority', 'levelOrder', 'pickRate', 'winRate'],
        d?.options.map((r) => [ability(r.abilityPriority), ability(r.levelOrder), ...rates(r)])
      )
    ]),
    panel('build', sections.build, (d) =>
      (['starting', 'boots'] as const).map((key) => itemTable(key, d?.slots[key]))
    ),
    panel('matchups', sections.matchups, (d) =>
      (['favorable', 'unfavorable'] as const).map((key) =>
        table(
          key,
          ['champion', 'winRate', 'matchupRate'],
          d?.[key].map((r) => [
            entities('champion', [r.championId]),
            percent(r.winRate),
            percent(r.advantage)
          ])
        )
      )
    ),
    panel('synergies', sections.synergies, (d) => [
      table(
        'synergies',
        ['champion', 'winRate', 'games'],
        d?.synergies.map((r) => [
          entities('champion', [r.championId]),
          percent(r.winRate),
          text(formatCount(r.games))
        ])
      )
    ]),
    chartPanel('trend', sections.trend, (d) => ({
      kind: 'line',
      axis: 'patch',
      points: d.points
        .toSorted((a, b) => a.patch.localeCompare(b.patch, undefined, { numeric: true }))
        .map((r) => ({ label: r.patch, winRate: r.winRate }))
    })),
    panel('tierStats', sections.tierStats, (d) => [
      table(
        'tierStats',
        ['tier', 'winRate', 'pickRate', 'banRate'],
        d?.tiers.map((r) => [
          tier(r.tierId),
          percent(r.winRate),
          percent(r.pickRate),
          percent(r.banRate)
        ])
      )
    ]),
    chartPanel('durations', sections.durations, (d) => ({
      kind: 'bar',
      axis: 'duration',
      points: d.durations
        .toSorted((a, b) => a.rangeId - b.rangeId)
        .map((r) => ({ label: r.range, winRate: r.winRate, rank: r.rank }))
    }))
  ]

  if (view.position === 'JUNGLE') {
    panels.push({ key: 'jungle', state: sections.jungle, tables: [] })
  }

  return panels
}
