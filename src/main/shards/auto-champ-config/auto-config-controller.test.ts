import type { ChampSelectSession } from '@shared/types/league-client/champ-select'
import type { GameflowSession } from '@shared/types/league-client/gameflow'
import { reaction } from 'mobx'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { describe, expect, it, onTestFinished, vi } from 'vitest'

import { ChampSelectState } from '../league-client/lc-state/champ-select'
import { GameflowState } from '../league-client/lc-state/gameflow'
import { AutoChampConfigController } from './auto-config-controller'
import type { AutoChampionConfigMainContext } from './context'
import { AutoChampConfigSettings } from './state'

vi.mock('@main/i18n', () => ({ i18next: { t: (key: string) => key } }))

const middleRunes = { primaryStyleId: 8200, subStyleId: 8100, selectedPerkIds: [8214] }
const topRunes = { primaryStyleId: 8000, subStyleId: 8400, selectedPerkIds: [8010] }
const ignite = { spell1Id: 4, spell2Id: 14 }
const teleport = { spell1Id: 4, spell2Id: 12 }

function setup() {
  const settings = new AutoChampConfigSettings()
  settings.setEnabled(true)

  const champSelect = new ChampSelectState()
  const gameflow = new GameflowState()
  gameflow.setSession({
    gameData: { queue: { gameMode: 'CLASSIC', type: 'RANKED_SOLO_5x5' } }
  } as GameflowSession)

  const perks = {
    getPerkInventory: vi.fn(async () => ({ data: { canAddCustomPage: false } })),
    getPerkPages: vi.fn(async () => ({ data: [{ id: 1 }] })),
    postPerkPage: vi.fn(async () => ({ data: { id: 2 } })),
    putPage: vi.fn(),
    putCurrentPage: vi.fn()
  }
  const setSummonerSpells = vi.fn()
  const chatSend = vi.fn()
  const sendEvent = vi.fn()
  const context = {
    settings,
    ipc: { sendEvent },
    leagueClient: {
      data: {
        champSelect,
        gameflow,
        chat: { conversations: { championSelect: { id: 'draft' } } },
        gameData: { champions: {}, perkstyles: { styles: {} }, perks: {}, summonerSpells: {} }
      },
      api: {
        perks,
        chat: { chatSend },
        champSelect: { setSummonerSpells }
      }
    },
    logger: { info: vi.fn(), warn: vi.fn() },
    mobxUtils: {
      reaction: (...args: Parameters<typeof reaction>) => {
        const dispose = reaction(...args)
        onTestFinished(() => dispose())
        return dispose
      }
    }
  } as unknown as AutoChampionConfigMainContext
  new AutoChampConfigController(context).watch()

  const select = (assignedPosition: string, cellId = 1) => {
    champSelect.setSession({
      localPlayerCellId: cellId,
      myTeam: [{ cellId, assignedPosition, championId: 103 }]
    } as ChampSelectSession)
  }

  return { settings, champSelect, select, perks, setSummonerSpells, chatSend, sendEvent }
}

describe('automatic champion presets', () => {
  it('reapplies both presets after a lane swap but not a pick order swap', async () => {
    const { settings, champSelect, select, perks, setSummonerSpells } = setup()
    settings.updateRunes(103, 'ranked-middle', middleRunes)
    settings.updateRunes(103, 'ranked-top', topRunes)
    settings.updateSummonerSpells(103, 'ranked-middle', ignite)
    settings.updateSummonerSpells(103, 'ranked-top', teleport)

    select('middle')
    champSelect.setCurrentChampion(103)
    expect(setSummonerSpells).toHaveBeenCalledWith(ignite)
    await nextTurn()
    expect(perks.putPage).toHaveBeenCalledWith(expect.objectContaining(middleRunes))

    select('middle', 4)
    select('top', 4)
    expect(setSummonerSpells.mock.calls).toEqual([[ignite], [teleport]])
    await nextTurn()
    expect(perks.putPage).toHaveBeenLastCalledWith(expect.objectContaining(topRunes))
    expect(perks.putPage).toHaveBeenCalledTimes(2)
  })

  it('picks lane-specific spells even without saved runes', () => {
    const { settings, champSelect, select, setSummonerSpells } = setup()
    settings.updateSummonerSpells(103, 'ranked-default', ignite)
    settings.updateSummonerSpells(103, 'ranked-top', teleport)

    select('middle')
    champSelect.setCurrentChampion(103)
    select('top')

    expect(setSummonerSpells.mock.calls).toEqual([[ignite], [teleport]])
  })

  it('applies the lane runes and default spells when the session arrives after the champion', async () => {
    const { settings, champSelect, select, perks, setSummonerSpells } = setup()
    settings.updateRunes(103, 'ranked-top', topRunes)
    settings.updateSummonerSpells(103, 'ranked-default', teleport)

    champSelect.setCurrentChampion(103)
    expect(setSummonerSpells).not.toHaveBeenCalled()
    select('top')

    expect(setSummonerSpells.mock.calls).toEqual([[teleport]])
    await nextTurn()
    expect(perks.putPage).toHaveBeenCalledWith(expect.objectContaining(topRunes))
  })

  it('discards a late inventory response after the new lane has applied its runes', async () => {
    const { settings, champSelect, select, perks } = setup()
    settings.updateRunes(103, 'ranked-middle', middleRunes)
    settings.updateRunes(103, 'ranked-top', topRunes)
    const inventory = Promise.withResolvers<{ data: { canAddCustomPage: boolean } }>()
    perks.getPerkInventory.mockReturnValueOnce(inventory.promise)

    select('middle')
    champSelect.setCurrentChampion(103)
    select('top')
    await nextTurn()
    expect(perks.putPage).toHaveBeenCalledWith(expect.objectContaining(topRunes))

    inventory.resolve({ data: { canAddCustomPage: true } })
    await nextTurn()
    expect(perks.postPerkPage).not.toHaveBeenCalled()
    expect(perks.putPage).toHaveBeenCalledOnce()
    expect(perks.putCurrentPage).toHaveBeenCalledOnce()
  })

  it('drops a pending page lookup even when the new lane has no local preset', async () => {
    const { settings, champSelect, select, perks } = setup()
    settings.updateRunes(103, 'ranked-middle', middleRunes)
    const pages = Promise.withResolvers<{ data: { id: number }[] }>()
    perks.getPerkPages.mockReturnValueOnce(pages.promise)

    select('middle')
    champSelect.setCurrentChampion(103)
    await nextTurn()
    expect(perks.getPerkPages).toHaveBeenCalledOnce()

    select('top')
    pages.resolve({ data: [{ id: 1 }] })
    await nextTurn()
    expect(perks.putPage).not.toHaveBeenCalled()
    expect(perks.putCurrentPage).not.toHaveBeenCalled()
  })

  it('does not activate a page after automatic configuration is disabled mid-write', async () => {
    const { settings, champSelect, select, perks } = setup()
    settings.updateRunes(103, 'ranked-middle', middleRunes)
    perks.getPerkInventory.mockResolvedValueOnce({ data: { canAddCustomPage: true } })
    const write = Promise.withResolvers<void>()
    perks.putPage.mockReturnValueOnce(write.promise)

    select('middle')
    champSelect.setCurrentChampion(103)
    await nextTurn()
    expect(perks.putPage).toHaveBeenCalledWith(expect.objectContaining({ id: 2, ...middleRunes }))

    settings.setEnabled(false)
    write.resolve()
    await nextTurn()
    expect(perks.putCurrentPage).not.toHaveBeenCalled()
  })

  it('ignores late rune and spell notifications after leaving champion select', async () => {
    const { settings, champSelect, select, perks, setSummonerSpells, chatSend, sendEvent } = setup()
    settings.updateRunes(103, 'ranked-middle', middleRunes)
    settings.updateSummonerSpells(103, 'ranked-middle', ignite)
    const activation = Promise.withResolvers<void>()
    const spells = Promise.withResolvers<void>()
    perks.putCurrentPage.mockReturnValueOnce(activation.promise)
    setSummonerSpells.mockReturnValueOnce(spells.promise)

    select('middle')
    champSelect.setCurrentChampion(103)
    await nextTurn()
    expect(perks.putCurrentPage).toHaveBeenCalledWith(1)
    expect(setSummonerSpells).toHaveBeenCalledWith(ignite)

    champSelect.setSession(null)
    activation.resolve()
    spells.reject(new Error('Session ended'))
    await nextTurn()
    expect(sendEvent).not.toHaveBeenCalled()
    expect(chatSend).not.toHaveBeenCalled()
  })
})
