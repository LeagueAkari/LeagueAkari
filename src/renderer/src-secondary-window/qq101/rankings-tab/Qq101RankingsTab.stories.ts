import {
  provideAkariResourceProvider,
  useAkariResourceProvider
} from '@renderer-shared/providers/akari-resource'
import type {
  Qq101ChampionDataOverview,
  RankingBoard
} from '@secondary-window/shards/champion-data/qq101/types'
import type { Qq101PairQuery } from '@shared/http-api-axios-helper/qq101'
import type { Qq101ChampionDataPreferences } from '@shared/types/champion-data'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'

import Qq101RankingsTab from './Qq101RankingsTab.vue'

const heroes = [103, 121, 86, 136, 222, 412, 64, 22, 1, 81, 67, 157]
const base = heroes.map((championId, index) => ({
  championId,
  rank: index + 1,
  rankChange: index % 3 === 0 ? 2 : -1,
  winRate: 0.56 - index * 0.007,
  pickRate: 0.12 - index * 0.004,
  bestPartners: [],
  averageDeathTimeSeconds: 30,
  killParticipationRate: 0.6,
  damageShare: 0.2,
  damageTakenShare: 0.2
}))

const classicChampions = base.map((row, index) => ({
  ...row,
  classicChampionId: row.championId + 60000,
  position: 'ALL' as const,
  strengthTier: `T${index % 5}`,
  banRate: 0.02,
  counterChampionIds: []
}))
const classicBaseIds = new Map(
  classicChampions.map((row) => [row.classicChampionId, row.championId])
)

const overviews: Record<Qq101ChampionDataPreferences['mode'], Qq101ChampionDataOverview> = {
  ranked: {
    mode: 'ranked',
    data: {
      date: '20260926',
      patch: '16.19',
      champions: base.map((row, index) => ({
        ...row,
        rowKey: `${row.championId}:MIDDLE`,
        position: 'MIDDLE',
        strengthTier: `T${index % 5}`,
        banRate: 0.02,
        counterChampionIds: [],
        dailyAverageSurge: null,
        isHot: false
      }))
    }
  },
  classic: {
    mode: 'classic',
    data: {
      date: '20260926',
      champions: classicChampions
    }
  },
  aram: { mode: 'aram', data: { date: '20260926', champions: base } },
  aram_mayhem: {
    mode: 'aram_mayhem',
    board: 'champions',
    data: base.map((row, index) => ({
      ...row,
      id: row.championId,
      wins: 32400,
      strengthTier: `T${index % 4}`,
      change: row.rankChange
    }))
  }
}

const examples = (ids: number[]) =>
  ids.map((id, index) => ({
    id,
    rank: index + 1,
    winRate: 0.54 - index * 0.01,
    pickRate: 0.15 - index * 0.02,
    change: 1,
    reliable: 0.04,
    lift: 0.05 - index * 0.01,
    games: 32000,
    coverage: 31
  }))

const augments = examples([2132, 1068, 1030, 1379]).map((row) => ({
  ...row,
  rarity: 'kGold' as const
}))
const items = examples([6616, 2517, 3100, 3003]).map((row) => ({ ...row, representative: 37 }))

const synergies = heroes
  .flatMap((championId, index) =>
    heroes.slice(index + 1).map((partner) => ({
      champions: [{ championId }, { championId: partner }],
      winRate: 0.55,
      pickRate: 0.002
    }))
  )
  .map((pair, index) => ({ ...pair, rank: index + 1 }))

const meta = {
  title: 'Champion Data/QQ101 Rankings',
  component: Qq101RankingsTab,
  args: {
    loadedPreferences: null,
    overview: null,
    patches: [],
    pairQuery: { championId: null, firstRole: 'all', secondRole: 'all' },
    board: 'champions',
    loading: false,
    error: null,
    preferences: { mode: 'ranked', tier: 26, position: 'all', patch: '16.19' }
  },
  render: (args, context) => ({
    components: { Qq101RankingsTab },
    setup() {
      const preferences = ref({ ...args.preferences })
      const resources = useAkariResourceProvider()

      provideAkariResourceProvider({
        ...resources,
        champions: {
          ...resources.champions,
          name: (id) => resources.champions.name(classicBaseIds.get(id) ?? id),
          icon: (id) => resources.champions.icon(classicBaseIds.get(id) ?? id)
        }
      })

      const board = ref<RankingBoard>(args.board)
      const pairQuery = ref<Qq101PairQuery>({ ...args.pairQuery })
      const overview = computed<Qq101ChampionDataOverview>(() => {
        const mode = preferences.value.mode
        if (mode !== 'aram_mayhem' || board.value === 'champions') {
          return overviews[mode]
        }

        if (board.value === 'augments') {
          return { mode, board: 'augments', data: augments }
        }

        if (board.value === 'items') {
          return { mode, board: 'items', data: items }
        }

        const { championId, firstRole, secondRole } = pairQuery.value
        const rows = synergies.filter(({ champions }) => {
          const [a, b] = champions.map((hero) => hero.championId)
          return (
            (!championId || a === championId || b === championId) &&
            (firstRole === 'all' || resources.champions.roles(a).includes(firstRole)) &&
            (secondRole === 'all' || resources.champions.roles(b).includes(secondRole))
          )
        })

        return { mode, board: 'synergies', data: { date: '20260925', synergies: rows } }
      })

      const change = (update: Partial<Qq101ChampionDataPreferences>) => {
        preferences.value = { ...preferences.value, ...update }
      }
      return {
        args,
        preferences,
        overview,
        change,
        board,
        pairQuery,
        width: context.parameters.previewWidth ?? 530
      }
    },
    template:
      '<div :style="{ height: \'620px\', width: width + \'px\', maxWidth: \'100%\', display: \'flex\' }"><Qq101RankingsTab v-bind="args" :preferences="preferences" :loaded-preferences="preferences" :overview="overview" v-model:board="board" :pair-query="pairQuery" @query-pairs="pairQuery = $event" :patches="[\'16.19\', \'16.18\']" @change="change" /></div>'
  })
} satisfies Meta<typeof Qq101RankingsTab>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {}
export const Wide: Story = { parameters: { previewWidth: 960 } }
export const InitialLoading: Story = {
  args: { loading: true },
  render: (args) => ({
    components: { Qq101RankingsTab },
    setup: () => ({ args }),
    template:
      '<div style="height: 620px; width: 530px; max-width: 100%; display: flex"><Qq101RankingsTab v-bind="args" /></div>'
  })
}
export const Mayhem: Story = {
  args: { preferences: { mode: 'aram_mayhem', tier: 255, position: 'all', patch: '16.19' } }
}
export const Aram: Story = {
  args: { preferences: { mode: 'aram', tier: 255, position: 'all', patch: null } }
}
export const Classic: Story = {
  args: { preferences: { mode: 'classic', tier: 255, position: 'all', patch: null } }
}
export const Updating: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Network unavailable' } }
