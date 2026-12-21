// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Markdown } from './Markdown'
import type { MarkdownLinks, MarkdownProps } from './markdown-view'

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
})

function show(content: string, links: MarkdownLinks, props: Partial<MarkdownProps> = {}): HTMLElement {
    const made = document.createElement('div')
    document.body.append(made)
    host = made
    root = createRoot(made)
    act(() => root?.render(<Markdown {...props} content={content} links={links} />))
    return made
}

/** Presses a link as a reader would, and says whether the browser was left to follow it. */
function press(link: Element, init: MouseEventInit = {}): boolean {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init })
    act(() => {
        link.dispatchEvent(event)
    })
    return !event.defaultPrevented
}

const address = (target: string, heading?: string) => `#/page/${encodeURIComponent(target)}${heading === undefined ? '' : `/${heading}`}`

describe('Markdown links with addresses', () => {
    it('gives a link between notes the address href makes, its heading included', () => {
        const page = show('See [[Nightly export]] and [[Nightly export#Steps]].', { onOpen: vi.fn(), href: address })
        const [plain, headed] = page.querySelectorAll('a[data-wiki-link]')
        expect(plain.getAttribute('href')).toBe('#/page/Nightly%20export')
        expect(headed.getAttribute('href')).toBe('#/page/Nightly%20export/Steps')
    })

    it('opens the note on a plain press and leaves a modified or middle press to the browser', () => {
        const onOpen = vi.fn()
        const link = show('See [[Nightly export#Steps]].', { onOpen, href: address }).querySelector('a[data-wiki-link]')!
        expect(press(link)).toBe(false)
        expect(onOpen).toHaveBeenCalledWith('Nightly export', 'Steps')
        for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
            expect(press(link, init), JSON.stringify(init)).toBe(true)
        }
        expect(onOpen).toHaveBeenCalledTimes(1)
    })

    it('gives an embed drawn as a framed link the address too', () => {
        const onOpen = vi.fn()
        const link = show('![[Nightly export]]', { onOpen, href: address }).querySelector('[data-embed] a')!
        expect(link.getAttribute('href')).toBe('#/page/Nightly%20export')
        expect(press(link, { metaKey: true })).toBe(true)
        expect(press(link)).toBe(false)
        expect(onOpen).toHaveBeenCalledWith('Nightly export', undefined)
    })

    it('keeps # and opens on every press without an address, or with one that may not be followed', () => {
        for (const href of [undefined, () => undefined, () => 'javascript:alert(1)']) {
            const onOpen = vi.fn()
            const link = show('See [[harbor]].', { onOpen, href }).querySelector('a[data-wiki-link]')!
            expect(link.getAttribute('href')).toBe('#')
            expect(press(link, { metaKey: true })).toBe(false)
            expect(onOpen).toHaveBeenCalledWith('harbor', undefined)
            act(() => root?.unmount())
            host?.remove()
        }
    })
})

const TITLES: Record<string, string> = {
    'runbooks/nightly-export': 'Nightly export runbook',
    'harbor:runbooks/sync-inventory': 'Syncing the inventory',
}

/** The note's title for a path the app knows, the heading after a colon; nothing for any other. */
const titled = vi.fn((target: string, heading?: string) => {
    const title = TITLES[target]
    if (title === undefined) return undefined
    return heading === undefined ? title : `${title}: ${heading}`
})

describe('Markdown links with labels', () => {
    afterEach(() => titled.mockClear())

    it('draws the words label gives a link without a label of its own', () => {
        const link = show('See [[runbooks/nightly-export]].', { onOpen: vi.fn(), label: titled }).querySelector('a[data-wiki-link]')!
        expect(link.textContent).toBe('Nightly export runbook')
        expect(titled).toHaveBeenCalledWith('runbooks/nightly-export', undefined)
    })

    it("keeps a link's own label, never asking for words", () => {
        const link = show('See [[runbooks/nightly-export|the runbook]].', { onOpen: vi.fn(), label: titled }).querySelector(
            'a[data-wiki-link]',
        )!
        expect(link.textContent).toBe('the runbook')
        expect(titled).not.toHaveBeenCalled()
    })

    it("keeps the link's own words when label gives none, or empty ones", () => {
        const page = show('See [[runbooks/send-digest]] and [[runbooks/send-digest#Retries]].', { onOpen: vi.fn(), label: titled })
        const [plain, headed] = page.querySelectorAll('a[data-wiki-link]')
        expect(plain.textContent).toBe('runbooks/send-digest')
        expect(headed.textContent).toBe('runbooks/send-digest › Retries')
        act(() => root?.unmount())
        host?.remove()
        const empty = show('See [[runbooks/send-digest]].', { onOpen: vi.fn(), label: () => '' }).querySelector('a[data-wiki-link]')!
        expect(empty.textContent).toBe('runbooks/send-digest')
    })

    it("passes the heading, and a vault's prefix as part of the target", () => {
        const link = show('See [[harbor:runbooks/sync-inventory#Retries]].', { onOpen: vi.fn(), label: titled }).querySelector(
            'a[data-wiki-link]',
        )!
        expect(titled).toHaveBeenCalledWith('harbor:runbooks/sync-inventory', 'Retries')
        expect(link.textContent).toBe('Syncing the inventory: Retries')
    })

    it('gives href, exists and onOpen the raw target and heading', () => {
        const onOpen = vi.fn()
        const exists = vi.fn(() => true)
        const href = vi.fn(address)
        const link = show('See [[runbooks/nightly-export#Steps]].', { onOpen, href, exists, label: titled }).querySelector(
            'a[data-wiki-link]',
        )!
        expect(link.textContent).toBe('Nightly export runbook: Steps')
        expect(link.getAttribute('data-wiki-link')).toBe('runbooks/nightly-export')
        expect(link.getAttribute('href')).toBe('#/page/runbooks%2Fnightly-export/Steps')
        expect(href).toHaveBeenCalledWith('runbooks/nightly-export', 'Steps')
        expect(exists).toHaveBeenCalledWith('runbooks/nightly-export')
        expect(press(link)).toBe(false)
        expect(onOpen).toHaveBeenCalledWith('runbooks/nightly-export', 'Steps')
    })

    it("draws the words in an embed's framed link, and an embed's own label over them", () => {
        const onOpen = vi.fn()
        const embed = vi.fn(() => null)
        const framed = show('![[runbooks/nightly-export#Steps]]', { onOpen, embed, label: titled }).querySelector('[data-embed] a')!
        expect(framed.textContent).toBe('Nightly export runbook: Steps')
        expect(embed).toHaveBeenCalledWith('runbooks/nightly-export', 'Steps')
        expect(press(framed)).toBe(false)
        expect(onOpen).toHaveBeenCalledWith('runbooks/nightly-export', 'Steps')
        act(() => root?.unmount())
        host?.remove()
        const own = show('![[runbooks/nightly-export|the runbook]]', { onOpen, label: titled }).querySelector('[data-embed] a')!
        expect(own.textContent).toBe('the runbook')
    })

    it("draws the words as a link's words with live off", () => {
        const page = show('See [[runbooks/nightly-export]].', { onOpen: vi.fn(), label: titled }, { live: false })
        expect(page.querySelector('a')).toBeNull()
        expect(page.textContent).toContain('See Nightly export runbook.')
    })

    it('draws markup in the words as text, never as markdown or HTML', () => {
        const words = '<img src=x onerror="alert(1)"> **bold** [away](https://example.org) <b>loud</b>'
        for (const allowHtml of [false, true]) {
            const link = show('See [[runbooks/nightly-export]].', { onOpen: vi.fn(), label: () => words }, { allowHtml }).querySelector(
                'a[data-wiki-link]',
            )!
            expect(link.textContent).toBe(words)
            expect(link.children).toHaveLength(0)
            act(() => root?.unmount())
            host?.remove()
        }
    })
})
