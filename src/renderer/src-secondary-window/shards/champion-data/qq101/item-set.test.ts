import { combinations, heroItems } from '@shared/data-adapter/qq101/mayhem'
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

it('waits for both Mayhem equipment sections and keeps triples together', () => {
  const view = loadingDetailView(55, { mode: 'aram_mayhem', kind: 'champion', patch: '16.24' })
  if (view.mode !== 'aram_mayhem' || view.kind !== 'champion') {
    throw new Error('Expected a Mayhem champion')
  }

  view.sections.combos = {
    status: 'ready',
    data: { core: combinations('3089,4645,6655_1_52.56_0.7_14.12_437075'), boots: [] }
  }
  view.sections.heroItems = { status: 'loading' }

  expect(buildQq101ItemSet(view, 'Katarina', translate)).toBeNull()

  view.sections.heroItems = {
    status: 'ready',
    data: heroItems('123430_56.94_1.0_31074_17695_高样本')
  }
  expect(
    buildQq101ItemSet(view, 'Katarina', translate)?.groups.map((group) => group.itemIds)
  ).toEqual([[3089, 4645, 6655], [123430]])
})
