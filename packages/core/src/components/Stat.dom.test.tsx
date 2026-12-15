// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Stat } from './Stat'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

/** Each step's size in px, as the type scale draws it. */
const PX: Record<string, number> = {
    'text-statistic-hero': 48,
    'text-statistic': 32,
    'text-page': 24,
    'text-base': 16,
    'text-sm': 15,
    'text-xs': 13,
    'text-2xs': 11,
}
/** The room the value row gives, in px. */
let room = 68

const sizeOf = (element: Element) => {
    const step = [...element.classList].find((one) => one in PX)
    return step === undefined ? 16 : PX[step]
}

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    // A page that lays out: a figure's character is 0.55 of its size wide, and the value's row is `room` wide.
    vi.spyOn(Range.prototype, 'getBoundingClientRect').mockImplementation(function (this: Range) {
        const element = this.startContainer as Element
        const width = (element.textContent?.length ?? 0) * 0.55 * sizeOf(element)
        return { width, height: 0, x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, toJSON: () => ({}) } as DOMRect
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
        () => ({ width: room, height: 0, x: 0, y: 0, top: 0, left: 0, right: room, bottom: 0, toJSON: () => ({}) }) as DOMRect,
    )
})

afterAll(() => {
    vi.restoreAllMocks()
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
    room = 68
})

function draw(node: React.ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
    return () => host?.querySelector<HTMLElement>('[data-slot="stat-value"]')?.className ?? ''
}

describe('Stat value fit', () => {
    it('steps a long figure down by its own width until it fits a narrow tile, on one line', () => {
        const classes = draw(<Stat variant="tile" label="Received" value="₱98,449.50" />)
        // 10 characters: 0.55 × 13 × 10 = 71.5 is too wide for 68, 0.55 × 11 × 10 = 60.5 fits.
        expect(classes()).toContain('text-2xs')
        expect(classes()).toContain('whitespace-nowrap')
        expect(classes()).not.toContain('@max-')
    })

    it('keeps a short figure at the full size in the same tile', () => {
        const classes = draw(<Stat variant="tile" label="Queued" value={42} />)
        expect(classes()).toMatch(/\btext-statistic\b/)
    })

    it('measures again when the value changes', () => {
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
        act(() => root?.render(<Stat variant="tile" label="Received" value="₱98,449.50" />))
        act(() => root?.render(<Stat variant="tile" label="Received" value="₱98" />))
        // 0.55 × 32 × 3 = 52.8 fits at the tile's own size.
        expect(host.querySelector('[data-slot="stat-value"]')?.className).toMatch(/\btext-statistic\b/)
    })

    it('wraps at its spaces only where even the last step is too wide', () => {
        room = 40
        const classes = draw(<Stat variant="tile" label="Last failure" value="Nothing yet" />)
        expect(classes()).toContain('text-2xs')
        expect(classes()).toContain('text-balance')
        expect(classes()).not.toContain('whitespace-nowrap')
    })
})
