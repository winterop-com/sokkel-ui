// @vitest-environment happy-dom
import type { FeatureCollection } from 'geojson'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'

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
    const map = {
        on: () => undefined,
        off: () => undefined,
        hasImage: (name: string) => images.has(name),
        addImage: (name: string, _image: unknown, options: { sdf?: boolean }) => images.set(name, options),
        updateImage: () => undefined,
        addSource: (id: string, spec: { data: FeatureCollection }) => sources.set(id, spec.data),
        getSource: () => ({ setData: () => undefined }),
        removeSource: (id: string) => sources.delete(id),
        addLayer: (spec: FakeLayer) => layers.set(spec.id, spec),
        getLayer: (id: string) => layers.get(id),
        removeLayer: (id: string) => layers.delete(id),
        getLayersOrder: () => [...layers.keys()],
        setLayoutProperty: () => undefined,
        setPaintProperty: () => undefined,
        setFeatureState: () => undefined,
        getContainer: () => document.body,
        queryRenderedFeatures: () => [],
    }
    return { map: map as unknown as MapContextValue['map'], layers, sources, images }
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
        host.remove()
    }
})

/** Draws a point layer over a fake map and hands back what the map was given. */
function draw(props: Partial<PointLayerProps>) {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const fake = fakeMap()
    const host = document.createElement('div')
    document.body.append(host)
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
