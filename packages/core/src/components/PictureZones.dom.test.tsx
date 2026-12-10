// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { PictureZones, type PictureZone, type PicturePoint } from './PictureZones'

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

function draw(node: React.ReactNode): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
    return host
}

function press(target: Element | null, key: string, type: 'keydown' | 'keyup' = 'keydown', init: KeyboardEventInit = {}) {
    act(() => target?.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, ...init })))
}

const ZONES: PictureZone[] = [
    {
        id: 'quay',
        name: 'Quay',
        kind: 'region',
        points: [
            [0.1, 0.1],
            [0.4, 0.1],
            [0.4, 0.4],
        ],
    },
    {
        id: 'gate',
        name: 'Gate line',
        kind: 'line',
        points: [
            [0.5, 0.2],
            [0.5, 0.8],
        ],
    },
    {
        id: 'yard',
        name: 'Yard',
        kind: 'line',
        points: [
            [0.6, 0.6],
            [0.9, 0.6],
        ],
    },
]

const stop = (box: HTMLElement) => box.querySelector<HTMLElement>('[role="option"][tabindex="0"]')

describe('PictureZones', () => {
    it('lists the zones as one tab stop, on the picked zone', () => {
        const box = draw(<PictureZones zones={ZONES} selected="gate" onSelect={() => undefined} />)
        expect(box.querySelector('[role="listbox"]')?.getAttribute('aria-label')).toBe('Zones')
        expect(box.querySelectorAll('[role="option"]')).toHaveLength(3)
        expect(stop(box)?.textContent).toBe('Gate line')
        expect(box.querySelector('[aria-selected="true"]')?.textContent).toBe('Gate line')
    })

    it('moves between the zones with the arrows, Home and End, stopping at the ends', () => {
        const box = draw(<PictureZones zones={ZONES} onSelect={() => undefined} />)
        const reached: (string | null | undefined)[] = []
        for (const key of ['ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowUp', 'Home', 'ArrowLeft', 'End']) {
            press(stop(box), key)
            reached.push(stop(box)?.textContent)
        }
        expect(reached).toEqual(['Gate line', 'Yard', 'Yard', 'Gate line', 'Quay', 'Quay', 'Yard'])
        expect(document.activeElement?.textContent).toBe('Yard')
    })

    it('picks a zone on Enter, and lets the picked one go', () => {
        const picked: (string | undefined)[] = []
        const box = draw(<PictureZones zones={ZONES} selected="quay" onSelect={(id) => picked.push(id)} />)
        press(stop(box), 'ArrowDown')
        press(stop(box), 'Enter')
        press(stop(box), 'ArrowUp')
        press(stop(box), ' ')
        expect(picked).toEqual(['gate', undefined])
    })

    it('draws no list without onSelect, or while drawing', () => {
        expect(draw(<PictureZones zones={ZONES} />).querySelector('[role="listbox"]')).toBeNull()
        act(() => root?.render(<PictureZones zones={ZONES} onSelect={() => undefined} draw="line" />))
        expect(host?.querySelector('[role="listbox"]')).toBeNull()
    })

    it('draws with the cursor: the arrows move it, Enter places a point, Enter at the last point finishes', () => {
        let drawn: PicturePoint[] = []
        const box = draw(<PictureZones zones={ZONES} draw="region" onDrawn={(points) => (drawn = points)} />)
        const layer = box.querySelector('[data-slot="zone-draw"]')
        const live = () => box.querySelector('[aria-live]')?.textContent
        press(layer, 'Enter')
        expect(live()).toBe('Point 1 placed')
        press(layer, 'ArrowRight', 'keydown', { shiftKey: true })
        press(layer, 'ArrowRight')
        expect(live()).toBe('Cursor at 56% across, 50% down')
        press(layer, 'Enter')
        press(layer, 'ArrowDown', 'keydown', { shiftKey: true })
        press(layer, 'Enter')
        expect(drawn).toEqual([])
        press(layer, 'Enter')
        expect(drawn.map(([x, y]) => [Math.round(x * 100), Math.round(y * 100)])).toEqual([
            [50, 50],
            [56, 50],
            [56, 55],
        ])
    })

    it('holds the cursor inside the picture', () => {
        const box = draw(<PictureZones zones={ZONES} draw="line" />)
        const layer = box.querySelector('[data-slot="zone-draw"]')
        for (let step = 0; step < 12; step += 1) press(layer, 'ArrowUp', 'keydown', { shiftKey: true })
        expect(box.querySelector('[aria-live]')?.textContent).toBe('Cursor at 50% across, 0% down')
    })

    it('gives up a drawing on Escape', () => {
        let cancelled = 0
        let drawn = 0
        const box = draw(<PictureZones zones={ZONES} draw="line" onDrawCancel={() => (cancelled += 1)} onDrawn={() => (drawn += 1)} />)
        const layer = box.querySelector('[data-slot="zone-draw"]')
        press(layer, 'Enter')
        press(layer, 'Escape')
        press(layer, 'Enter')
        press(layer, 'Enter')
        expect([cancelled, drawn]).toEqual([1, 0])
    })
})
