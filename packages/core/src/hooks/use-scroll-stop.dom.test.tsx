// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Inspector } from '../components/Inspector'
import { Kiosk } from '../components/Kiosk'
import { Section } from '../components/Section'
import { Shell } from '../components/Shell'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

// A box 400 tall, with content of the height a test gives: happy-dom lays nothing out.
let content = 900
const LAYOUT = { clientHeight: () => 400, scrollHeight: () => content }
const before = new Map<string, PropertyDescriptor | undefined>()

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('min-width'),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
    }))
    for (const [name, get] of Object.entries(LAYOUT)) {
        before.set(name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name))
        Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get })
    }
})

afterAll(() => {
    vi.unstubAllGlobals()
    for (const [name, descriptor] of before) {
        if (descriptor === undefined) Reflect.deleteProperty(HTMLElement.prototype, name)
        else Object.defineProperty(HTMLElement.prototype, name, descriptor)
    }
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    content = 900
})

function mount(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
}

/** Lets the scroller read its content again. */
const settle = () => act(async () => new Promise((done) => setTimeout(done, 260)))

describe('a scroller with nothing in it to focus', () => {
    const TEXT = <p>harbor</p>
    const BUTTON = <button type="button">harbor</button>
    const PLACES: [string, string, (body: ReactElement) => ReactElement][] = [
        ['the page of a shell', 'main', (body) => <Shell rail={null}>{body}</Shell>],
        [
            'a section that fills its place',
            'section .overflow-auto',
            (body) => (
                <Section title="Log" variant="boxed" fill>
                    {body}
                </Section>
            ),
        ],
        ['an inspector', '.overflow-y-auto', (body) => <Inspector title="Node">{body}</Inspector>],
        [
            'the aside of a kiosk',
            '[data-slot="kiosk-aside"]',
            (body) => <Kiosk title="Harbor" label="Harbor" aside={body} children={null} />,
        ],
    ]

    it.each(PLACES)('is a tab stop in %s, and is none with a control in it', (_, selector, draw) => {
        mount(draw(TEXT))
        const at = () => host?.querySelector(selector)
        expect(at()).not.toBeNull()
        expect(at()?.getAttribute('tabindex')).toBe('0')
        act(() => root?.render(draw(BUTTON)))
        act(() => root?.unmount())
        mount(draw(BUTTON))
        expect(at()?.hasAttribute('tabindex')).toBe(false)
    })

    it('is no tab stop while all of it shows', () => {
        content = 400
        mount(<Shell rail={null}>{TEXT}</Shell>)
        expect(host?.querySelector('main')?.hasAttribute('tabindex')).toBe(false)
    })

    it('follows its content, and keeps the stop while it has the focus', async () => {
        const page = (body: ReactElement) => <Shell rail={null}>{body}</Shell>
        mount(page(TEXT))
        const main = host?.querySelector('main')
        act(() => main?.focus())
        act(() => root?.render(page(BUTTON)))
        await settle()
        expect(document.activeElement).toBe(main)
        expect(main?.getAttribute('tabindex')).toBe('0')
        act(() => main?.blur())
        await settle()
        expect(main?.hasAttribute('tabindex')).toBe(false)
    })
})
