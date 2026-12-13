import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'
import { describe, expect, it } from 'vitest'

import {
    composeStyle,
    DARK_BASEMAP,
    darkGround,
    inksLabels,
    LIGHT_BASEMAP,
    SATELLITE_BASEMAP,
    scaleLabels,
    STREETS_BASEMAP,
} from './basemap'

const STYLE: StyleSpecification = {
    version: 8,
    glyphs: 'https://example.org/{fontstack}/{range}.pbf',
    sources: {},
    layers: [
        { id: 'background', type: 'background', paint: { 'background-color': '#111' } },
        {
            id: 'place_city',
            type: 'symbol',
            source: 'openmaptiles',
            layout: { 'text-field': '{name}' },
            paint: { 'text-color': '#ccc', 'text-halo-color': '#000' },
        },
    ],
}

const place = (style: StyleSpecification) => style.layers.find((layer) => layer.id === 'place_city') as { paint: Record<string, unknown> }

describe('a basemap label scale', () => {
    const symbol = (layout: Record<string, unknown>) => ({ id: 'label', type: 'symbol', source: 's', layout }) as LayerSpecification
    const sizes = (layer: LayerSpecification) => [layer.layout?.['text-size' as never], layer.layout?.['icon-size' as never]]

    it('scales a set size, and the default where none is set', () => {
        expect(sizes(scaleLabels(symbol({ 'text-field': 'x', 'text-size': 12 }), 2))[0]).toBe(24)
        expect(sizes(scaleLabels(symbol({ 'text-field': 'x', 'icon-image': 'pin' }), 2))).toEqual([32, 2])
    })

    it("scales a zoom curve's outputs and leaves its stops", () => {
        const curve = ['interpolate', ['linear'], ['zoom'], 3, 10, 8, ['get', 'size']]
        expect(sizes(scaleLabels(symbol({ 'text-field': 'x', 'text-size': curve }), 2))[0]).toEqual([
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            20,
            8,
            ['*', ['get', 'size'], 2],
        ])
        const step = ['step', ['zoom'], 10, 6, 14]
        expect(sizes(scaleLabels(symbol({ 'text-field': 'x', 'text-size': step }), 2))[0]).toEqual(['step', ['zoom'], 20, 6, 28])
        expect(
            sizes(
                scaleLabels(
                    symbol({
                        'text-field': 'x',
                        'text-size': {
                            stops: [
                                [4, 10],
                                [10, 16],
                            ],
                        },
                    }),
                    2,
                ),
            )[0],
        ).toEqual({
            stops: [
                [4, 20],
                [10, 32],
            ],
        })
    })

    it('leaves the labels as they are at 1, and every layer but a symbol', () => {
        const layer = symbol({ 'text-field': 'x', 'text-size': 12 })
        expect(scaleLabels(layer, 1)).toBe(layer)
        const line = { id: 'road', type: 'line', source: 's' } as LayerSpecification
        expect(scaleLabels(line, 2)).toBe(line)
    })

    it('reaches the basemap labels composeStyle draws', () => {
        const drawn = composeStyle(STYLE, undefined, { ground: 'white', ink: 'black', opacity: 1, visible: true, labelScale: 2 })
        expect(drawn.layers.find((layer) => layer.id === 'place_city')?.layout?.['text-size' as never]).toBe(32)
    })
})

describe('place names over a basemap', () => {
    it('are inked in the tokens when the basemap is as dark as the scheme', () => {
        const drawn = composeStyle(STYLE, undefined, { ground: 'white', ink: 'black', opacity: 1, visible: true, inked: true })
        expect(place(drawn).paint['text-color']).toBe('black')
        expect(place(drawn).paint['text-halo-color']).toBe('white')
    })

    it("keep the basemap's own colors when it is darker or lighter than the scheme", () => {
        const drawn = composeStyle(STYLE, undefined, { ground: 'white', ink: 'black', opacity: 1, visible: true, inked: false })
        expect(place(drawn).paint['text-color']).toBe('#ccc')
        expect(place(drawn).paint['text-halo-color']).toBe('#000')
    })

    it('follow the basemap tone against the scheme, for every basemap the library offers', () => {
        expect(inksLabels(DARK_BASEMAP, true)).toBe(true)
        expect(inksLabels(DARK_BASEMAP, false)).toBe(false)
        expect(inksLabels(LIGHT_BASEMAP, false)).toBe(true)
        expect(inksLabels(LIGHT_BASEMAP, true)).toBe(false)
        expect(inksLabels(STREETS_BASEMAP, false)).toBe(true)
        expect(inksLabels(STREETS_BASEMAP, true)).toBe(false)
        expect(inksLabels(SATELLITE_BASEMAP, true)).toBe(true)
        expect(inksLabels({ id: 'custom', name: 'Custom', style: 'https://example.org/style.json' }, false)).toBe(true)
        expect(inksLabels({ id: 'custom', name: 'Custom', style: 'https://example.org/style.json' }, true)).toBe(true)
    })
})

describe('the scheme over a basemap', () => {
    it('is dark over a dark basemap in the light scheme, and the page scheme otherwise', () => {
        expect(darkGround(DARK_BASEMAP, false)).toBe(true)
        expect(darkGround(SATELLITE_BASEMAP, false)).toBe(true)
        expect(darkGround(DARK_BASEMAP, true)).toBe(false)
        expect(darkGround(LIGHT_BASEMAP, false)).toBe(false)
        expect(darkGround(STREETS_BASEMAP, true)).toBe(false)
        expect(darkGround({ id: 'custom', name: 'Custom', style: 'https://example.org/style.json' }, false)).toBe(false)
    })
})
