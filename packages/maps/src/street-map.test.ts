import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'
import { describe, expect, it } from 'vitest'

import { basemapCredits, basemapKey, composeStyle, hasTiles, QUIET_BASEMAP, writesNames, type Basemap } from './basemap'
import { STREET_SOURCE_ID, streetColors, streetKey, streetLines, streetStyle, type Street, type StreetMap } from './street-map'

const STREETS: readonly Street[] = [
    {
        road: 'main',
        name: 'Harbor Road',
        line: [
            [5, 60],
            [5.1, 60],
        ],
    },
    {
        road: 'motorway',
        tunnel: true,
        line: [
            [5, 60],
            [5, 60.1],
        ],
    },
    { road: 'path', line: [[5, 60]] },
]
const OWN: StreetMap = { streets: STREETS, credits: [{ label: 'Tidevann Charts' }] }
const TILED: StreetMap = { tiles: ['https://example.org/{z}/{x}/{y}.pbf'], maxZoom: 13, credits: [{ label: 'Tidevann Charts' }] }
const look = { palette: streetColors(false), family: '"Plex Sans", sans-serif' }
const ids = (style: StyleSpecification) => style.layers.map((layer) => layer.id)
const layer = (style: StyleSpecification, id: string) =>
    style.layers.find((each) => each.id === id) as LayerSpecification & {
        layout: Record<string, unknown>
        paint: Record<string, unknown>
    }

describe('the streets of an app', () => {
    it('are lines in the schema of the tiles, without those that have no length', () => {
        expect(streetLines(STREETS).features.map((street) => street.properties)).toEqual([
            { class: 'trunk', name: 'Harbor Road' },
            { class: 'motorway', brunnel: 'tunnel' },
        ])
    })

    it('are made one time for each array, and a new array has a new key', () => {
        expect(streetLines(STREETS)).toBe(streetLines(STREETS))
        expect(streetKey(OWN)).toBe(streetKey({ ...OWN }))
        expect(streetKey({ ...OWN, streets: [...STREETS] })).not.toBe(streetKey(OWN))
    })

    it('are drawn without water, green areas, borders and places', () => {
        const style = streetStyle(OWN, look)
        expect(style.sources[STREET_SOURCE_ID].type).toBe('geojson')
        expect(ids(style).every((id) => /^(tunnel|road|street-name)-/.test(id))).toBe(true)
    })
})

describe('the style of a street map', () => {
    const style = streetStyle(TILED, look)

    it('reads its tiles to their deepest zoom', () => {
        expect(style.sources[STREET_SOURCE_ID]).toEqual({ type: 'vector', tiles: ['https://example.org/{z}/{x}/{y}.pbf'], maxzoom: 13 })
    })

    it('has tunnels below all roads, and every casing below every road', () => {
        const order = ids(style)
        const at = (id: string) => order.indexOf(id)
        expect(at('tunnel-motorway')).toBeLessThan(at('road-main-casing'))
        expect(at('road-motorway-casing')).toBeLessThan(at('road-path'))
        expect(at('road-main')).toBeLessThan(at('road-motorway'))
        expect(at('road-motorway')).toBeLessThan(at('border-region'))
        // The engine places the last layer first, so a country's name goes before a street's.
        expect(at('street-name-motorway')).toBeLessThan(at('town-name-part'))
        expect(at('town-name-part')).toBeLessThan(at('town-name-country'))
    })

    it('writes with the fonts of the page and needs no font server', () => {
        expect(style.glyphs).toBeUndefined()
        expect(writesNames(style)).toBe(true)
        expect(layer(style, 'town-name-city').layout['text-font']).toEqual(['"Plex Sans"', 'sans-serif'])
        expect(layer(style, 'town-name-capital').layout['text-font']).toEqual(['SemiBold', '"Plex Sans"', 'sans-serif'])
    })

    it('has a halo that grows with the names', () => {
        expect(layer(streetStyle(TILED, { ...look, labelScale: 2 }), 'town-name-city').paint['text-halo-width']).toBe(2.4)
    })
})

describe('a basemap with a street map', () => {
    const own: Basemap = { id: 'own', name: 'Own', streetMap: OWN }

    it('always has its credits, and needs a server only for tiles', () => {
        expect(basemapCredits(own).map((credit) => credit.label)).toEqual(['Tidevann Charts'])
        expect(basemapCredits(QUIET_BASEMAP)).toHaveLength(3)
        expect([hasTiles(own), hasTiles(QUIET_BASEMAP)]).toEqual([false, true])
        expect(basemapKey(own)).toBe(streetKey(OWN))
    })

    it('keeps the names that the map writes itself, which a map without fonts leaves out', () => {
        const names = { id: 'wui-regions-labels', type: 'symbol', source: 'wui-regions-labels', layout: { 'text-field': 'x' } }
        const before = { version: 8, sources: {}, layers: [names] } as StyleSpecification
        const options = { ground: 'white', ink: 'black', opacity: 1, visible: true }
        expect(ids(composeStyle(streetStyle(OWN, look), before, options))).toContain('wui-regions-labels')
        expect(ids(composeStyle({ version: 8, sources: {}, layers: [] }, before, options))).not.toContain('wui-regions-labels')
    })
})
