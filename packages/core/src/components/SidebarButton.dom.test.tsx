// @vitest-environment happy-dom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { useShortcuts } from '../hooks/use-shortcuts'
import { isApple } from '../lib/keys'
import { DockLayout, useDockLayout } from './DockLayout'
import { Rail } from './Rail'
import { Shell } from './Shell'
import { TopBar } from './TopBar'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
    localStorage.clear()
})

function mount(node: ReactNode): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(node))
    return host
}

const press = (target: EventTarget = document.body) =>
    act(() => {
        target.dispatchEvent(
            new KeyboardEvent('keydown', {
                key: 'b',
                code: 'KeyB',
                ctrlKey: !isApple(),
                metaKey: isApple(),
                bubbles: true,
                cancelable: true,
            }),
        )
    })

const button = (name: string) => host?.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`) ?? null

function App({ onBold, children }: { onBold?: () => void; children?: ReactNode }) {
    const [collapsed, setCollapsed] = useState(false)
    return (
        <Shell
            rail={
                <Rail
                    name="Tidevann"
                    groups={[{ id: 'top', entries: [{ id: 'runs', label: 'Runs', href: '#' }] }]}
                    collapsed={collapsed}
                    onCollapsedChange={setCollapsed}
                />
            }
            top={<TopBar trail={[{ label: 'Runs' }]} />}
        >
            {onBold !== undefined && <Bold run={onBold} />}
            {children}
        </Shell>
    )
}

function Bold({ run }: { run: () => void }) {
    useShortcuts([{ id: 'bold', key: 'b', mod: true, run }], [run])
    return null
}

describe("the rail's sidebar button", () => {
    it('is the same element in both states, so a press keeps the focus', () => {
        mount(<App />)
        const first = button('Collapse the navigation')
        first?.focus()
        act(() => first?.click())
        expect(button('Expand the navigation')).toBe(first)
        expect(document.activeElement).toBe(first)
        expect(first?.getAttribute('aria-expanded')).toBe('false')
    })

    it('is pressed by Mod+B, also from an input, but not from an editor of rich text', () => {
        mount(
            <App>
                <input aria-label="Name" />
                <div contentEditable role="textbox" aria-label="Note" suppressContentEditableWarning />
            </App>,
        )
        press()
        expect(button('Expand the navigation')).not.toBeNull()
        press(host?.querySelector('input') ?? undefined)
        expect(button('Collapse the navigation')).not.toBeNull()
        press(host?.querySelector('[role="textbox"]') ?? undefined)
        expect(button('Collapse the navigation')).not.toBeNull()
    })

    it("leaves the keys to an app's own binding", () => {
        let bold = 0
        mount(<App onBold={() => (bold += 1)} />)
        press()
        expect(bold).toBe(1)
        expect(button('Collapse the navigation')).not.toBeNull()
    })
})

const PANELS = [
    { id: 'hierarchy', title: 'Hierarchy', content: 'Pier scene' },
    { id: 'console', title: 'Console', content: 'Loaded' },
]
const IDS = PANELS.map((panel) => panel.id)

function Editor() {
    const dock = useDockLayout({
        id: 'editor',
        panels: IDS,
        defaultValue: { left: { panels: ['hierarchy'] }, bottom: { panels: ['console'] } },
    })
    return (
        <Shell rail={null} railMode="none" top={<TopBar sidebar={dock.toggle('left')} trail={[{ label: 'Pier scene' }]} />}>
            <DockLayout panels={PANELS} value={dock.value} onValueChange={dock.onValueChange} toggleOutside={['left']}>
                Viewport
            </DockLayout>
            <output>{String(dock.value.maximized)}</output>
            <button type="button" aria-label="Maximize" onClick={() => dock.onValueChange({ ...dock.value, maximized: 'bottom' })} />
        </Shell>
    )
}

const side = (name: string, slot: string) => host?.querySelector(`[data-slot="dock-layout-${slot}"][data-side="${name}"]`) ?? null

describe("the top bar's sidebar button", () => {
    it('folds and opens the left pane of a dock layout, which draws no button of its own for it', () => {
        mount(<Editor />)
        expect(side('left', 'pane')?.querySelector('button[aria-label="Fold"]')).toBeNull()
        expect(side('bottom', 'pane')?.querySelector('button[aria-label="Fold"]')).not.toBeNull()
        act(() => button('Hide the sidebar')?.click())
        expect(side('left', 'pane')).toBeNull()
        expect(side('left', 'strip')?.querySelectorAll('button')).toHaveLength(1)
        expect(button('Open the left pane')).toBeNull()
        press()
        expect(side('left', 'pane')).not.toBeNull()
        expect(button('Hide the sidebar')?.getAttribute('aria-expanded')).toBe('true')
    })

    it('keeps the layout under its id', () => {
        mount(<Editor />)
        act(() => button('Hide the sidebar')?.click())
        act(() => root?.unmount())
        host?.remove()
        mount(<Editor />)
        expect(button('Show the sidebar')).not.toBeNull()
    })

    it('is closed while another pane is maximized, and opens by restoring that one', () => {
        mount(<Editor />)
        act(() => button('Maximize')?.click())
        expect(side('left', 'pane')).toBeNull()
        act(() => button('Show the sidebar')?.click())
        expect(side('left', 'pane')).not.toBeNull()
        expect(host?.querySelector('output')?.textContent).toBe('null')
    })
})
