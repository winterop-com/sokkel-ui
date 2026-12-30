// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { SUB_NAV_WORDS, SubNav } from './SubNav'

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

/** A column the app holds open, with what it heard. */
function Column({ heard, start = true }: { heard: boolean[]; start?: boolean }) {
    const [open, setOpen] = useState(start)
    return (
        <SubNav
            title="Folders"
            from="always"
            open={open}
            onOpenChange={(next) => {
                heard.push(next)
                setOpen(next)
            }}
        >
            <button type="button">harbor</button>
        </SubNav>
    )
}

function draw(element: React.ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
    return host
}

const edge = () => host?.querySelector<HTMLElement>('[role="separator"], [role="button"]') ?? null
const box = () => host?.querySelector<HTMLElement>('[data-sub-nav]') ?? null
const said = () => host?.querySelector('[aria-live]')?.textContent?.trim()
const key = (target: Element | null, name: string, repeat = false) =>
    act(() => target?.dispatchEvent(new KeyboardEvent('keydown', { key: name, repeat, bubbles: true, cancelable: true })))
const pointer = (type: string, clientX: number) => new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX })

describe('SubNav', () => {
    it('draws no fold of its own, nor a live region, without onOpenChange', () => {
        const html = renderToStaticMarkup(
            <SubNav title="Folders">
                <p>harbor</p>
            </SubNav>,
        )
        expect(html).not.toContain('aria-live')
        expect(html).toContain(`aria-label="${SUB_NAV_WORDS.resize}"`)
    })

    it('folds from the keyboard one step past the narrowest, and opens again from its folded edge', () => {
        const heard: boolean[] = []
        draw(<Column heard={heard} />)
        key(edge(), 'Home')
        expect(edge()?.getAttribute('aria-valuenow')).toBe('192')
        // A held key's repeats stop at the narrowest.
        key(edge(), 'ArrowLeft', true)
        expect(heard).toEqual([])
        key(edge(), 'ArrowLeft')
        expect(heard).toEqual([false])
        expect(box()?.hasAttribute('inert')).toBe(true)
        expect(box()?.style.width).toBe('0px')
        expect(edge()?.getAttribute('aria-label')).toBe(SUB_NAV_WORDS.show)
        expect(edge()?.getAttribute('aria-valuenow')).toBeNull()
        expect(said()).toBe(SUB_NAV_WORDS.folded)
        key(edge(), 'Enter')
        expect(heard).toEqual([false, true])
        expect(box()?.hasAttribute('inert')).toBe(false)
        expect(box()?.style.width).toBe('192px')
        expect(said()).toBe(SUB_NAV_WORDS.unfolded)
    })

    it('keeps the arrow a step above the narrowest', () => {
        const heard: boolean[] = []
        draw(<Column heard={heard} />)
        key(edge(), 'ArrowLeft')
        expect(heard).toEqual([])
        expect(edge()?.getAttribute('aria-valuenow')).toBe('224')
    })

    it('previews the fold while dragged below half its narrowest, and folds on release at the width it started from', async () => {
        const heard: boolean[] = []
        draw(<Column heard={heard} />)
        act(() => edge()?.dispatchEvent(pointer('pointerdown', 240)))
        act(() => document.dispatchEvent(pointer('pointermove', 120)))
        expect(box()?.hasAttribute('data-folding')).toBe(false)
        act(() => document.dispatchEvent(pointer('pointermove', 90)))
        expect(box()?.hasAttribute('data-folding')).toBe(true)
        expect(box()?.style.width).toBe('192px')
        // Back above the line the preview ends; below it again it comes back.
        act(() => document.dispatchEvent(pointer('pointermove', 100)))
        expect(box()?.hasAttribute('data-folding')).toBe(false)
        act(() => document.dispatchEvent(pointer('pointermove', 40)))
        await act(async () => new Promise((done) => setTimeout(done, 40)))
        act(() => document.dispatchEvent(pointer('pointerup', 40)))
        expect(heard).toEqual([false])
        expect(box()?.hasAttribute('data-folding')).toBe(false)
        expect(box()?.style.width).toBe('0px')
        expect(said()).toBe(SUB_NAV_WORDS.folded)
        // The app's toggle brings it back at the width it had before the drag.
        act(() => root?.render(<SubNav title="Folders" from="always" open onOpenChange={() => undefined} children="harbor" />))
        expect(box()?.style.width).toBe('240px')
    })

    it('stops at its narrowest on a drag that does not go far enough, as before', () => {
        const heard: boolean[] = []
        draw(<Column heard={heard} />)
        act(() => edge()?.dispatchEvent(pointer('pointerdown', 240)))
        act(() => document.dispatchEvent(pointer('pointermove', 150)))
        act(() => document.dispatchEvent(pointer('pointerup', 150)))
        expect(heard).toEqual([])
        expect(box()?.style.width).toBe('192px')
    })

    it('lets the pointer pass through its folded edge, which stays a keyboard stop', () => {
        draw(<Column heard={[]} start={false} />)
        expect(edge()?.className).toContain('pointer-events-none')
        expect(edge()?.tabIndex).toBe(0)
        expect(box()?.hasAttribute('inert')).toBe(true)
    })
})
