import { expect, it } from 'vitest'

import { loadingDetailView } from './details-controller'
import { buildQq101ItemSet } from './item-set'
import type { Qq101DetailView } from './types'

const translate = (key: string, values?: { order: number }) => values?.order.toString() ?? key
const build = (...itemIds: number[]) => ({ itemIds, rank: 1, pickRate: 0.2, winRate: 0.5 })

it('keeps Rift combinations together and later purchases in separate candidate lists', () => {
  const view = loadingDetailView(55, {
    mode: 'ranked',
    patch: '16.23',
    position: 'MIDDLE',
    tier: 255
  }) as Extract<Qq101DetailView, { mode: 'ranked' }>

  view.sections.build = {
    status: 'ready',
    data: {
      championId: 55,
      date: '',
      slots: {
        starting: [build(1056, 2003, 2003)],
        boots: [],
        core: [build(3115, 4645, 3089)],
        fourth: [build(3157), build(3135)],
        fifth: [],
        sixth: [build(3102)]
      }
    }
  }

  const plan = buildQq101ItemSet(view, 'Katarina', translate)
  expect(plan?.groups.map((group) => group.itemIds)).toEqual([
    [1056, 2003, 2003],
    [3115, 4645, 3089],
    [3157, 3135],
    [3102]
  ])
  expect(plan?.groups.slice(-2).map((group) => group.title)).toEqual(['4', '6'])

  view.sections.build = { status: 'loading' }
  expect(buildQq101ItemSet(view, 'Katarina', translate)).toBeNull()
})

it('preserves each full Mayhem build and ignores unrelated recommendations', () => {
  const data = {
    championId: 55,
    date: '',
    starting: [],
    boots: [],
    core: [],
    items: [],
    builds: [build(3153, 3302), build(3302, 3153)],
    augments: [],
    augmentsByQuality: [],
    skillOrders: [],
    partners: []
  }
  const view: Qq101DetailView = {
    mode: 'aram_mayhem',
    championId: 55,
    summary: { status: 'loading' },
    recommendations: { status: 'ready', data }
  }

  const plan = buildQq101ItemSet(view, 'Katarina', translate)
  expect(plan?.groups.map((group) => group.itemIds)).toEqual([
    [3153, 3302],
    [3302, 3153]
  ])

  data.builds = []
  expect(buildQq101ItemSet(view, 'Katarina', translate)).toBeNull()
})
