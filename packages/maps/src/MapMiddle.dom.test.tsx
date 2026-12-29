// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MapContext, type MapContextValue } from './context'
import type { LngLat } from './geometry'
import { labelRegistry } from './layer'
import { MapMiddle } from './MapMiddle'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const hosts: HTMLElement[] = []
afterEach(() => {
    for (const host of hosts.splice(0)) host.remove()
})

/** Draws the part over a map 800 by 600 at which a degree is 10 pixels, with `west` at its left edge and 60 at its top. */
function middle(west: number, takenMessage?: string) {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const [host, overlay, corner, container] = Array.from({ length: 4 }, () => document.createElement('div'))
    Object.defineProperty(container, 'clientWidth', { value: 800 })
    Object.defineProperty(container, 'clientHeight', { value: 600 })
    document.body.append(host, overlay, corner)
    hosts.push(host, overlay, corner)
    const calls: string[] = []
    const view = { west }
    const map = {
        getContainer: () => container,
        unproject: ([x, y]: [number, number]) => ({ lng: view.west + x / 10, lat: 60 - y / 10 }),
    }
    const value: MapContextValue = {
        map: map as unknown as MapContextValue['map'],
        scope: host,
        overlay,
        corners: { 'top-left': corner, 'top-right': host, 'bottom-left': host, 'bottom-right': host },
        dark: false,
        reading: 0,
        selected: null,
        select: () => undefined,
        register: () => () => undefined,
        holdCamera: () => {
            calls.push('held')
            return () => calls.push('let go')
        },
        takeClicks: () => undefined,
        labels: labelRegistry(),
    }
    const onTake = vi.fn((at: LngLat) => calls.push(at.join(' ')))
    act(() =>
        createRoot(host).render(
            <MapContext value={value}>
                <MapMiddle label="Moor here" onTake={onTake} takenMessage={takenMessage} />
            </MapContext>,
        ),
    )
    return { overlay, view, calls, button: corner.querySelector('button') }
}

describe('the middle of a map', () => {
    it('gives the place below the cross as the map is at the press, and holds the camera there', () => {
        const { button, view, calls } = middle(-30)
        view.west = -20
        act(() => button?.click())
        expect(calls).toEqual(['held', '20 30'])
    })

    it('gives a longitude from -180 to 180 when the map moved past the date line', () => {
        const { button, calls } = middle(150)
        act(() => button?.click())
        expect(calls.at(-1)).toBe('-170 30')
    })

    it('says that the place is set after each press, and nothing before the first', () => {
        const { overlay, button } = middle(0, 'The mooring is set')
        const said = () => overlay.querySelector('[role="status"]')?.textContent
        expect(said()).toBe('')
        act(() => button?.click())
        expect(said()).toBe('The mooring is set')
        // The same words with a space are a new text, which a screen reader says again.
        act(() => button?.click())
        expect(said()).toBe('The mooring is set\u00a0')
        act(() => button?.click())
        expect(said()).toBe('The mooring is set')
    })

    it('has no place for a message without one', () => {
        const { overlay, button } = middle(0)
        act(() => button?.click())
        expect(overlay.querySelector('[role="status"]')).toBeNull()
    })

    it('has a cross that takes no press and that a screen reader does not read, and a button with its words', () => {
        const { overlay, button } = middle(0)
        expect(overlay.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
        expect(button?.textContent).toBe('Moor here')
    })
})
