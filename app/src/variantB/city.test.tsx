import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { BuildMenu, buildCategories } from './BuildMenu'
import { TopHud } from './TopHud'
import type { CityProps } from './types'

const actions = (over: Partial<CityProps['actions']> = {}): CityProps['actions'] => ({
  busy: false, agencyBusy: false, newsOn: false, disabled: false,
  onRun: vi.fn(), onRunAgent: vi.fn(), onDrill: vi.fn(), onResetGuest: vi.fn(), ...over,
})

describe('TopHud', () => {
  it('renders the chips with labels and aria text', () => {
    const html = renderToStaticMarkup(<TopHud hud={{ kiros: 15, block: null, programs: 2, cms: 1, beacon: { state: 'alert', text: 'ALERT in Tokyo' } }} />)
    for (const w of ['Kiros', 'On air', 'Programs', 'CMs', 'City status', 'ALERT in Tokyo', 'Stand by']) expect(html).toContain(w)
    expect(html).toContain('aria-label="City status: ALERT in Tokyo"')
    expect(html).toContain('data-tone="alert"')
  })
})

describe('BuildMenu (R3.2)', () => {
  it('holds the existing actions as real buttons in four categories', () => {
    const html = renderToStaticMarkup(<BuildMenu actions={actions()} />)
    expect(html).toContain('aria-label="Build menu"')
    for (const w of ['Broadcast', 'Agency', 'Emergency', 'System', 'Gateway Spike', 'Run the trigger now', 'Emergency drill', 'Fresh station']) expect(html).toContain(w)
    expect(html).not.toContain('Add CM Slot')
    expect((html.match(/<button/g) ?? []).length).toBe(4)
  })
  it('follows the disabled rules of EventPanel', () => {
    const tools = (a: CityProps['actions']) => Object.fromEntries(buildCategories(a).flatMap((c) => c.tools).map((t) => [t.key, t.disabled]))
    expect(tools(actions())).toMatchObject({ gateway_spike: false, agent: false, drill: false, reset: false })
    expect(tools(actions({ busy: true }))).toMatchObject({ gateway_spike: true, agent: false })
    expect(tools(actions({ agencyBusy: true }))).toMatchObject({ agent: true, drill: false })
    expect(tools(actions({ newsOn: true }))).toMatchObject({ drill: true })
    expect(tools(actions({ disabled: true }))).toMatchObject({ gateway_spike: true, agent: true, drill: true, reset: false })
  })
  it('calls the same handlers', () => {
    const a = actions()
    const t = Object.fromEntries(buildCategories(a).flatMap((c) => c.tools).map((x) => [x.key, x]))
    t.gateway_spike.onClick(); t.agent.onClick(); t.drill.onClick(); t.reset.onClick()
    expect(a.onRun).toHaveBeenCalledWith('gateway_spike')
    expect(a.onRunAgent).toHaveBeenCalled(); expect(a.onDrill).toHaveBeenCalled(); expect(a.onResetGuest).toHaveBeenCalled()
  })
})
