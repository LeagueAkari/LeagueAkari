import { describe, expect, it } from 'vitest'

import {
  SecondaryWindowSettings,
  SecondaryWindowState
} from '../window-manager/secondary-window/state'
import { ChampionDataSettings, ChampionDataState } from './state'

describe('automatic rune permission', () => {
  it('requires a live, shown secondary window and a source allowed by both the player and FG', () => {
    const window = { settings: new SecondaryWindowSettings(), state: new SecondaryWindowState() }
    const settings = new ChampionDataSettings()
    const state = new ChampionDataState(settings, window)

    window.state.setReady(true)
    window.state.setShow(true)
    expect(state.canAutoApplyRunes).toBe(false)

    settings.automation = { ...settings.automation, enabled: true }
    window.state.setStatus('minimized')
    expect(state.canAutoApplyRunes).toBe(true)

    window.state.setShow(false)
    expect(state.canAutoApplyRunes).toBe(false)

    window.state.setShow(true)
    window.settings.setEnabled(false)
    expect(state.canAutoApplyRunes).toBe(false)

    window.settings.setEnabled(true)
    window.state.setReady(false)
    expect(state.canAutoApplyRunes).toBe(false)

    window.state.setReady(true)
    settings.sourcePreferences = { defaultSource: 'opgg', enabled: { opgg: true, qq101: false } }
    state.opgg.enabled = false
    expect(state.canAutoApplyRunes).toBe(false)

    settings.sourcePreferences = { defaultSource: 'opgg', enabled: { opgg: true, qq101: true } }
    expect(state.canAutoApplyRunes).toBe(true)
  })
})
