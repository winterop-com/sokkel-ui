// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'

import { MapContext, type MapContextValue } from './context'
import type { LngLat } from './geometry'
import { labelRegistry } from './layer'
import { MapFollow } from './MapFollow'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

/** A map whose container takes the size the test gives it, keeping each move it is asked for. */
function fakeMap(width: number, height: number) {
    const heard = new Map<string, Set<() => void>>()
    const container = document.createElement('div')
    const size = { width, height }
    Object.defineProperty(container, 'clientWidth', { get: () => size.width })
    Object.defineProperty(container, 'clientHeight', { get: () => size.height })
    const eased: { center: LngLat; zoom?: number }[] = []
    const map = {
        on: (type: string, handler: () => void) => heard.set(type, (heard.get(type) ?? new Set()).add(handler)),
        off: (type: string, handler: () => void) => heard.get(type)?.delete(handler),
        getContainer: () => container,
        getZoom: () => 1,
        easeTo: (options: { center: LngLat; zoom?: number }) => eased.push(options),
    }
    /** The container takes a size, and the map hears of it as maplibre's `resize`. */
    const resize = (nextWidth: number, nextHeight: number) => {
        size.width = nextWidth
        size.height = nextHeight
        for (const handler of heard.get('resize') ?? []) handler()
    }
    return { map: map as unknown as MapContextValue['map'], eased, resize }
}

const hosts: HTMLElement[] = []
afterEach(() => {
    for (const host of hosts.splice(0)) host.remove()
})

/** Draws a follow in a fake map's context, counting the camera's holds and their releases. */
function follow(fake: ReturnType<typeof fakeMap>) {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const host = document.createElement('div')
    document.body.append(host)
    hosts.push(host)
    const camera = { holds: 0, released: 0 }
    const value: MapContextValue = {
        map: fake.map,
        scope: host,
        overlay: host,
        corners: { 'top-left': host, 'top-right': host, 'bottom-left': host, 'bottom-right': host },
        dark: false,
        reading: 0,
        selected: null,
        select: () => undefined,
        register: () => () => undefined,
        holdCamera: () => {
            camera.holds += 1
            return () => {
                camera.released += 1
            }
        },
        takeClicks: () => undefined,
        labels: labelRegistry(),
    }
    const root = createRoot(host)
    const draw = (position: LngLat) =>
        act(() =>
            root.render(
                <MapContext.Provider value={value}>
                    <MapFollow position={position} name="Patrol 7" zoom={8} onRelease={() => undefined} />
                </MapContext.Provider>,
            ),
        )
    return { draw, camera, unmount: () => act(() => root.unmount()) }
}

describe('a follow', () => {
    it('goes in to its zoom on its first move', () => {
        const fake = fakeMap(800, 600)
        const { draw } = follow(fake)
        draw([10.7, 59.9])
        expect(fake.eased).toHaveLength(1)
        expect(fake.eased[0]).toMatchObject({ center: [10.7, 59.9], zoom: 8 })
    })

    it('waits for the map to take its size before its first move, then goes in to its zoom', () => {
        // A map stacked under a split pane on a phone is drawn before it is given room.
        const fake = fakeMap(0, 0)
        const { draw } = follow(fake)
        draw([10.7, 59.9])
        draw([10.8, 59.9])
        expect(fake.eased).toHaveLength(0)
        act(() => fake.resize(360, 0))
        expect(fake.eased).toHaveLength(0)
        act(() => fake.resize(360, 400))
        expect(fake.eased).toHaveLength(1)
        expect(fake.eased[0]).toMatchObject({ center: [10.8, 59.9], zoom: 8 })
        draw([10.9, 59.9])
        expect(fake.eased).toHaveLength(2)
        expect(fake.eased[1].zoom).toBeUndefined()
    })

    it('holds the camera while it follows, and lets go of it when it ends', () => {
        const fake = fakeMap(800, 600)
        const { draw, camera, unmount } = follow(fake)
        draw([10.7, 59.9])
        draw([10.8, 59.9])
        expect(camera.holds).toBeGreaterThan(0)
        expect(camera.released).toBe(0)
        unmount()
        expect(camera.released).toBe(1)
    })
})
