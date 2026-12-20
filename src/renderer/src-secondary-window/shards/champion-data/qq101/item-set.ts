import type { RecommendedItemSet } from '../source-contract'
import type { Qq101DetailView } from './types'

export function buildQq101ItemSet(
  view: Qq101DetailView,
  championName: string,
  t: (key: string, values?: { order: number }) => string
): RecommendedItemSet | null {
  const groups: RecommendedItemSet['groups'] = []
  const title = [`[${t('common:appName')}] ${championName}`, t(`qq101.modes.${view.mode}`)]

  const addCombinations = (label: string, rows: { itemIds: number[] }[]) => {
    for (const [index, row] of rows.entries()) {
      groups.push({ title: `${label} #${index + 1}`, itemIds: row.itemIds })
    }
  }

  const addChoices = (label: string, rows: { itemIds: number[] }[]) => {
    if (rows.length) {
      groups.push({ title: label, itemIds: rows.flatMap((row) => row.itemIds) })
    }
  }

  if (view.mode === 'ranked') {
    if (view.sections.build.status !== 'ready' || !view.position) {
      return null
    }

    const position = view.position === 'SUPPORT' ? 'utility' : view.position.toLowerCase()
    title.push(t(`qq101.positions.${position}`))

    const { slots } = view.sections.build.data
    addCombinations(t('qq101.details.starting'), slots.starting)
    addChoices(t('qq101.details.boots'), slots.boots)
    addCombinations(t('qq101.details.core'), slots.core)
    addChoices(t('secondaryWindow.itemProgression.singleStage', { order: 4 }), slots.fourth)
    addChoices(t('secondaryWindow.itemProgression.singleStage', { order: 5 }), slots.fifth)
    addChoices(t('secondaryWindow.itemProgression.singleStage', { order: 6 }), slots.sixth)
  } else {
    if (view.kind !== 'champion') {
      return null
    }

    const { combos, heroItems } = view.sections

    if (
      [combos, heroItems].some(
        (section) => section.status !== 'ready' && section.status !== 'empty'
      )
    ) {
      return null
    }

    if (combos.status === 'ready') {
      addChoices(
        t('qq101.details.boots'),
        combos.data.boots.map((row) => ({ itemIds: row.ids }))
      )
      addCombinations(
        t('qq101.details.core'),
        combos.data.core.map((row) => ({ itemIds: row.ids }))
      )
    }

    if (heroItems.status === 'ready') {
      addChoices(
        t('qq101.details.items'),
        heroItems.data.map((row) => ({ itemIds: [row.itemId] }))
      )
    }
  }

  if (!groups.length) {
    return null
  }

  return {
    uid: `akari1-qq101-${view.mode === 'ranked' ? view.championId : view.entityId}-${view.mode}`,
    title: title.join(' - '),
    groups
  }
}
