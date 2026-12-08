import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Dock } from './Dock'
import { PaneTabs, paneTabId, type PaneTab } from './PaneTabs'
import { SidePanel } from './SidePanel'

const TABS: PaneTab[] = [
    { id: 'chat', label: 'Chat', content: 'asked' },
    { id: 'hierarchy', label: 'Hierarchy', content: 'Pier scene' },
    { id: 'tweaks', label: 'Tweaks', closable: true, content: 'Beam speed' },
]

describe('PaneTabs', () => {
    it('shows the default tab and its content as the tabpanel it labels', () => {
        const html = renderToStaticMarkup(<PaneTabs tabs={TABS} defaultValue="hierarchy" />)
        expect(html.match(/role="tab"/g)).toHaveLength(3)
        expect(html).toMatch(/aria-selected="true"[^>]*>Hierarchy</)
        expect(html).toContain('Pier scene')
        expect(html).not.toContain('Beam speed')
        expect(html).toMatch(/role="tabpanel"[^>]*aria-labelledby="[^"]*-tab-hierarchy"/)
    })

    it('draws add and more only when given, and a close only on a closable tab with onRemove', () => {
        const bare = renderToStaticMarkup(<PaneTabs tabs={TABS} />)
        expect(bare).not.toContain('aria-label="Add a tab"')
        expect(bare).not.toContain('aria-label="More actions"')
        expect(bare).not.toContain('Close Tweaks')
        const full = renderToStaticMarkup(<PaneTabs tabs={TABS} onAdd={() => undefined} onRemove={() => undefined} menu="Reset" />)
        expect(full).toContain('aria-label="Add a tab"')
        expect(full).toContain('aria-label="More actions"')
        expect(full).toContain('aria-label="Close Tweaks"')
        expect(full).not.toContain('Close Chat')
    })

    it('draws a count after the label and a disabled tab off but focusable', () => {
        const html = renderToStaticMarkup(
            <PaneTabs
                tabs={[
                    { id: 'step', label: 'Step' },
                    { id: 'problems', label: 'Problems', count: 3 },
                    { id: 'log', label: 'Log', disabled: true, hint: 'Not run yet' },
                ]}
            />,
        )
        expect(html).toMatch(/>Problems<span[^>]*>3<\/span>/)
        const log = html.slice(html.indexOf('data-tab="log"'))
        expect(log).toMatch(/^[^>]*><button[^>]*aria-disabled="true"/)
        expect(log).not.toMatch(/^[^>]*><button[^>]* disabled=""/)
    })

    it('composes with a panel the app draws, every tab controlling it', () => {
        const html = renderToStaticMarkup(<PaneTabs tabs={TABS.map(({ id, label }) => ({ id, label }))} panelId="pane" />)
        expect(html).not.toContain('role="tabpanel"')
        expect(html.match(/aria-controls="pane"/g)).toHaveLength(3)
        expect(html).toContain(`id="${paneTabId('pane', 'chat')}"`)
    })
})

describe('SidePanel and Dock with PaneTabs', () => {
    it('heads a side panel with a tab of one when it has an add or a menu', () => {
        const titled = renderToStaticMarkup(<SidePanel tabs={[{ id: 'scene', label: 'Scene', content: 'Dusk' }]} />)
        expect(titled).not.toContain('role="tab"')
        const tabbed = renderToStaticMarkup(<SidePanel tabs={[{ id: 'scene', label: 'Scene', content: 'Dusk' }]} menu="Reset" />)
        expect(tabbed.match(/role="tab"/g)).toHaveLength(1)
    })

    it('draws a left panel with its edge at the end', () => {
        const html = renderToStaticMarkup(<SidePanel side="left" tabs={TABS.map((tab) => ({ ...tab, content: tab.content }))} />)
        expect(html.indexOf('<aside')).toBeLessThan(html.indexOf('role="separator"'))
        expect(html).toContain('border-r')
    })

    it('draws a dock with tabs, the shown tab content its tabpanel, and keeps the title form', () => {
        const tabbed = renderToStaticMarkup(<Dock tabs={TABS} defaultValue="tweaks" />)
        expect(tabbed).toMatch(/aria-selected="true"[^>]*>Tweaks</)
        expect(tabbed).toContain('Beam speed')
        const titled = renderToStaticMarkup(<Dock title="Console">lines</Dock>)
        expect(titled).toContain('<h2')
        expect(titled).toContain('lines')
    })
})
