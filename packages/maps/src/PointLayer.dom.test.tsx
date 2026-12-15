// @vitest-environment happy-dom
import type { FeatureCollection, Point } from 'geojson'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'

import type { LngLat } from './geometry'
import { MapContext, type MapContextValue } from './context'
import { labelRegistry } from './layer'
import { PointLayer, type PointLayerProps } from './PointLayer'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

interface FakeLayer {
    id: string
    type: string
    layout?: Record<string, unknown>
    paint?: Record<string, unknown>
}

/** A map that keeps the sources, style layers and images a layer gives it. */
function fakeMap() {
    const layers = new Map<string, FakeLayer>()
    const sources = new Map<string, FeatureCollection>()
    const images = new Map<string, { sdf?: boolean }>()
    const handlers = new Map<string, Set<(event: unknown) => void>>()
    const canvas = document.createElement('canvas')
    const container = document.createElement('div')
    container.append(canvas)
    const set: FeatureCollection[] = []
    const states = new Map<string, boolean>()
    const map = {
        on: (name: string, handler: (event: unknown) => void) => {
            handlers.set(name, (handlers.get(name) ?? new Set()).add(handler))
        },
        once: (name: string, handler: (event: unknown) => void) => {
            const once = (event: unknown) => {
                handlers.get(name)?.delete(once)
                handler(event)
            }
            handlers.set(name, (handlers.get(name) ?? new Set()).add(once))
        },
        off: (name: string, handler: (event: unknown) => void) => {
            handlers.get(name)?.delete(handler)
        },
        getCanvas: () => canvas,
        getCanvasContainer: () => container,
        // A degree a pixel, from the map's top left, north up.
        project: ([lng, lat]: LngLat) => ({ x: lng * 10, y: -lat * 10 }),
        unproject: ([x, y]: [number, number]) => ({ lng: x / 10, lat: -y / 10 }),
        hasImage: (name: string) => images.has(name),
        addImage: (name: string, _image: unknown, options: { sdf?: boolean }) => images.set(name, options),
        updateImage: () => undefined,
        addSource: (id: string, spec: { data: FeatureCollection }) => sources.set(id, spec.data),
        getSource: () => ({ setData: (data: FeatureCollection) => set.push(data) }),
        removeSource: (id: string) => sources.delete(id),
        addLayer: (spec: FakeLayer) => layers.set(spec.id, spec),
        getLayer: (id: string) => layers.get(id),
        removeLayer: (id: string) => layers.delete(id),
        getLayersOrder: () => [...layers.keys()],
        setLayoutProperty: () => undefined,
        setPaintProperty: () => undefined,
        setFeatureState: ({ id }: { id: string }, state: Record<string, boolean>) => {
            if ('selected' in state) states.set(id, state.selected)
        },
        getContainer: () => document.body,
        queryRenderedFeatures: ([[x0, y0], [x1, y1]]: [[number, number], [number, number]]) =>
            SITES.features
                .filter((feature) => {
                    const [lng, lat] = (feature.geometry as Point).coordinates
                    return lng * 10 >= x0 && lng * 10 <= x1 && -lat * 10 >= y0 && -lat * 10 <= y1
                })
                .map((feature) => ({ properties: { __id: feature.id } })),
    }
    /** Hands an event to the map's handlers of its name. */
    const fire = (name: string, event: Record<string, unknown> = {}) => {
        let prevented = false
        for (const handler of handlers.get(name) ?? []) handler({ ...event, preventDefault: () => (prevented = true) })
        return prevented
    }
    return { map: map as unknown as MapContextValue['map'], layers, sources, images, set, fire, canvas, container, states }
}

const SITES: FeatureCollection = {
    type: 'FeatureCollection',
    features: [
        { type: 'Feature', id: 'harbor', properties: { kind: 'port' }, geometry: { type: 'Point', coordinates: [5.27, 60.4] } },
        { type: 'Feature', id: 'juniper', properties: { kind: 'depot' }, geometry: { type: 'Point', coordinates: [5.62, 59.0] } },
        { type: 'Feature', id: 'larkspur', properties: { kind: 'other' }, geometry: { type: 'Point', coordinates: [6.05, 62.48] } },
    ],
}

const drawn: { host: HTMLElement; root: Root }[] = []
afterEach(() => {
    for (const { host, root } of drawn.splice(0)) {
        act(() => root.unmount())
        host.parentElement?.remove()
    }
})

/** Draws a point layer over a fake map and hands back what the map was given. */
function draw(props: Partial<PointLayerProps>, selected: string | null = null) {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const fake = fakeMap()
    const host = document.createElement('div')
    const scope = document.createElement('div')
    scope.append(fake.container, host)
    document.body.append(scope)
    const value: MapContextValue = {
        map: fake.map,
        scope,
        overlay: host,
        corners: { 'top-left': host, 'top-right': host, 'bottom-left': host, 'bottom-right': host },
        dark: false,
        reading: 0,
        selected,
        select: () => undefined,
        register: () => () => undefined,
        holdCamera: () => () => undefined,
        takeClicks: () => undefined,
        labels: labelRegistry(),
    }
    const root = createRoot(host)
    drawn.push({ host, root })
    act(() =>
        root.render(
            <MapContext.Provider value={value}>
                <PointLayer id="sites" data={SITES} {...props} />
            </MapContext.Provider>,
        ),
    )
    return fake
}

describe('the shapes of points', () => {
    it('draws circles, with no images, by default', () => {
        const fake = draw({})
        expect(fake.layers.get('wui-sites-circle')?.type).toBe('circle')
        expect(fake.images.size).toBe(0)
    })

    it('draws every point in the shape the layer gives', () => {
        const fake = draw({ shape: 'diamond' })
        const points = fake.layers.get('wui-sites-circle')
        expect(points?.type).toBe('symbol')
        expect(points?.layout?.['icon-image']).toEqual(['concat', 'wui-point-', ['get', '__shape']])
        expect(fake.sources.get('wui-sites')?.features.map((feature) => feature.properties?.__shape)).toEqual([
            'diamond',
            'diamond',
            'diamond',
        ])
        expect([...fake.images]).toEqual(
            expect.arrayContaining([
                ['wui-point-square', expect.objectContaining({ sdf: true })],
                ['wui-point-diamond', expect.objectContaining({ sdf: true })],
            ]),
        )
    })

    it("draws each point in its feature's shape, a circle where it gives none", () => {
        const fake = draw({
            shape: (feature) =>
                feature.properties?.kind === 'port' ? 'square' : feature.properties?.kind === 'depot' ? 'diamond' : undefined,
        })
        expect(fake.sources.get('wui-sites')?.features.map((feature) => feature.properties?.__shape)).toEqual([
            'square',
            'diamond',
            'circle',
        ])
    })

    it('draws lights round whatever the shape', () => {
        const fake = draw({ shape: 'square', glow: true })
        expect(fake.layers.get('wui-sites-circle')?.type).toBe('circle')
    })
})

describe('moving points by hand', () => {
    /** Where the last data the map was given draws a point, and whether it is held up. */
    const drawnAt = (fake: ReturnType<typeof draw>, id: string) => {
        const feature = fake.set.at(-1)?.features.find((each) => each.properties?.__id === id)
        return { at: (feature?.geometry as { coordinates: LngLat } | undefined)?.coordinates, lifted: feature?.properties?.__lifted }
    }

    it('takes a point pressed, keeps the map from panning, and says where it was let go of', () => {
        const moves: [string, LngLat][] = []
        const fake = draw({ draggable: true, onPositionChange: (id, at) => moves.push([id, at]) })
        // The harbor is drawn at (52.7, -604); the press lands a pixel off it, and the point keeps that offset.
        let prevented = false
        act(() => {
            prevented = fake.fire('mousedown', { point: { x: 53.7, y: -604 }, originalEvent: { button: 0 } })
        })
        expect(prevented).toBe(true)
        expect(drawnAt(fake, 'harbor').lifted).toBe(true)
        act(() => void fake.fire('mousemove', { point: { x: 63.7, y: -614 } }))
        expect(drawnAt(fake, 'harbor')).toEqual({ at: [6.27, 61.4], lifted: true })
        act(() => void window.dispatchEvent(new MouseEvent('mouseup')))
        expect(moves).toEqual([['harbor', [6.27, 61.4]]])
        expect(drawnAt(fake, 'harbor')).toEqual({ at: [6.27, 61.4], lifted: false })
    })

    it('puts a point back on Escape, and tells nothing', () => {
        const moves: [string, LngLat][] = []
        const fake = draw({ draggable: true, onPositionChange: (id, at) => moves.push([id, at]) })
        act(() => void fake.fire('mousedown', { point: { x: 52.7, y: -604 }, originalEvent: { button: 0 } }))
        act(() => void fake.fire('mousemove', { point: { x: 80, y: -650 } }))
        act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
        expect(drawnAt(fake, 'harbor')).toEqual({ at: [5.27, 60.4], lifted: false })
        expect(moves).toEqual([])
    })

    it('leaves points alone that may not move, and every point without draggable', () => {
        const only = draw({ draggable: (feature) => feature.id !== 'harbor' })
        expect(only.fire('mousedown', { point: { x: 52.7, y: -604 }, originalEvent: { button: 0 } })).toBe(false)
        const none = draw({})
        expect(none.fire('mousedown', { point: { x: 52.7, y: -604 }, originalEvent: { button: 0 } })).toBe(false)
    })

    it('nudges the selected point with the arrow keys while the canvas has the keyboard', () => {
        const moves: [string, LngLat][] = []
        const fake = draw({ draggable: true, onPositionChange: (id, at) => moves.push([id, at]) }, 'juniper')
        const key = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
        act(() => void fake.canvas.dispatchEvent(key))
        expect(key.defaultPrevented).toBe(true)
        const far = new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true, cancelable: true })
        act(() => void fake.canvas.dispatchEvent(far))
        expect(moves.map(([id, [lng, lat]]) => [id, Number(lng.toFixed(2)), Number(lat.toFixed(2))])).toEqual([
            ['juniper', 6.02, 59],
            ['juniper', 6.02, 61.4],
        ])
    })
})

describe('things drawn as several points', () => {
    const kind = (feature: { properties: Record<string, unknown> | null }) => (feature.properties?.kind === 'other' ? undefined : 'pair')

    it('draws every point of the selected thing selected, and the others not', () => {
        const fake = draw({ group: kind }, 'pair')
        expect(fake.states).toEqual(
            new Map([
                ['harbor', true],
                ['juniper', true],
            ]),
        )
    })

    it('draws a point selected by its own id as before', () => {
        const fake = draw({ group: kind }, 'larkspur')
        expect(fake.states).toEqual(new Map([['larkspur', true]]))
    })
})
