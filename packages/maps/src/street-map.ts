import type { Feature, FeatureCollection, LineString } from 'geojson'
import type { ExpressionSpecification, FilterSpecification, LayerSpecification, SourceSpecification, StyleSpecification } from 'maplibre-gl'

import { STREET_SOURCE_ID, type Street, type StreetClass, type StreetMap } from './streets'

export { STREET_SOURCE_ID, streetKey } from './streets'
export type { Street, StreetClass, StreetCredits, StreetMap } from './streets'

const share = (percent: number) => `color-mix(in srgb, var(--foreground) ${String(percent)}%, var(--card))`

/** The colors of a street map in the light and the dark scheme: `card`, or a share of `foreground` on it. */
export function streetColors(dark: boolean) {
    const [ground, park, wood, water, border, path, street, casing, road, tunnel] = dark
        ? [0, 5, 8, 11, 30, 7, 9, 20, 5, 3]
        : [6, 10, 14, 24, 32, 9, 13, 18, 0, 8]
    return {
        ground: share(ground),
        park: share(park),
        wood: share(wood),
        water: share(water),
        border: share(border),
        path: share(path),
        street: share(street),
        casing: share(casing),
        road: share(road),
        tunnel: share(tunnel),
        ink: 'var(--foreground)',
        quiet: 'var(--muted-foreground)',
    }
}

export type StreetPalette = Record<keyof ReturnType<typeof streetColors>, string>

/** The classes of the OpenMapTiles schema for each class of street. */
const SCHEMA_CLASSES: Record<StreetClass, string[]> = {
    path: ['path'],
    street: ['minor', 'service', 'track'],
    main: ['trunk', 'primary', 'secondary', 'tertiary'],
    motorway: ['motorway'],
}

/** A size between two zooms, which grows by `base` with each. */
const grown = (base: number, from: number, thin: number, upto: number, thick: number): ExpressionSpecification => [
    'interpolate',
    base === 1 ? ['linear'] : ['exponential', base],
    ['zoom'],
    from,
    thin,
    upto,
    thick,
]

/** The name of a thing in Latin letters where it has one, and in English before its own language. */
const SAID_NAME: ExpressionSpecification = [
    'case',
    ['all', ['!=', ['coalesce', ['get', 'name:nonlatin'], ''], ''], ['has', 'name:latin']],
    ['get', 'name:latin'],
    ['coalesce', ['get', 'name_en'], ['get', 'name'], ''],
]

const PART_CLASSES = ['hamlet', 'isolated_dwelling', 'borough', 'suburb', 'quarter', 'neighbourhood', 'island']

interface PlaceLook {
    id: string
    filter: ExpressionSpecification
    zooms: [number, number]
    size: ExpressionSpecification
    bold?: boolean
    /** The name of a part of a town or a country: in capitals and quieter. */
    part?: boolean
}

const ofClass = (...classes: string[]): ExpressionSpecification => ['in', ['get', 'class'], ['literal', classes]]
const CAPITAL: ExpressionSpecification = ['==', ['get', 'capital'], 2]

/** The names of places, with the least first, because the engine places the last layer first. */
const PLACES: PlaceLook[] = [
    { id: 'part', filter: ofClass(...PART_CLASSES), zooms: [10, 24], size: grown(1, 10, 9, 13, 10.5), part: true },
    { id: 'village', filter: ofClass('village'), zooms: [9, 18], size: grown(1.2, 7, 10, 11, 12) },
    { id: 'town', filter: ofClass('town'), zooms: [6, 17], size: grown(1.2, 7, 12, 11, 14) },
    { id: 'city', filter: ['all', ofClass('city'), ['!', CAPITAL]], zooms: [3, 16], size: grown(1.2, 4, 11, 11, 18) },
    { id: 'capital', filter: ['all', ofClass('city'), CAPITAL], zooms: [3, 16], size: grown(1.2, 4, 12, 11, 20), bold: true },
    { id: 'state', filter: ofClass('state', 'province'), zooms: [5, 8], size: grown(1, 5, 10, 8, 13), part: true },
    { id: 'country', filter: ofClass('country'), zooms: [0, 9], size: grown(1, 2, 10, 6, 16), bold: true },
]

/** The first zoom at which the streets of a class have names. */
const NAMED_FROM: Record<StreetClass, number> = { path: 16, street: 15, main: 12, motorway: 12 }

const lines = new WeakMap<readonly Street[], FeatureCollection<LineString>>()
/** The streets of an app as lines with the properties of the OpenMapTiles schema, made one time for each array. */
export function streetLines(streets: readonly Street[]): FeatureCollection<LineString> {
    let made = lines.get(streets)
    if (made === undefined) {
        made = {
            type: 'FeatureCollection',
            features: streets
                .filter((street) => street.line.length > 1)
                .map(({ road, line, name, tunnel }): Feature<LineString> => ({
                    type: 'Feature',
                    properties: {
                        class: SCHEMA_CLASSES[road][0],
                        ...(name !== undefined && { name }),
                        ...(tunnel === true && { brunnel: 'tunnel' }),
                    },
                    geometry: { type: 'LineString', coordinates: line.map(([lng, lat]) => [lng, lat]) },
                })),
        }
        lines.set(streets, made)
    }
    return made
}

/** The font families of the names. A first name that no font has sets the weight, which the engine reads from it. */
function fonts(family: string, bold = false): string[] {
    const families = family
        .split(',')
        .map((name) => name.trim())
        .filter((name) => name !== '')
    return bold ? ['SemiBold', ...families] : families
}

/**
 * The style of a street map: water, green areas, streets by class, borders, and the names of places and streets.
 * It has one look, made of the colors in `palette`. The names use the fonts of `family` from the page, so the
 * style has no font server.
 */
export function streetStyle(
    source: StreetMap,
    { palette, family, labelScale = 1 }: { palette: StreetPalette; family: string; labelScale?: number },
): StyleSpecification {
    const tiled = source.tiles !== undefined
    const held: SourceSpecification =
        source.tiles === undefined
            ? { type: 'geojson', data: streetLines(source.streets), tolerance: 0.2 }
            : typeof source.tiles === 'string'
              ? { type: 'vector', url: source.tiles }
              : { type: 'vector', tiles: [...source.tiles], maxzoom: source.maxZoom ?? 14 }
    const from = (layer: string) => ({ source: STREET_SOURCE_ID, ...(tiled && { 'source-layer': layer }) })
    const isLine: ExpressionSpecification = ['==', ['geometry-type'], 'LineString']
    const inTunnel: ExpressionSpecification = ['==', ['get', 'brunnel'], 'tunnel']

    const area = (id: string, layer: string, color: string, filter?: FilterSpecification): LayerSpecification => ({
        id,
        type: 'fill',
        ...from(layer),
        ...(filter !== undefined && { filter }),
        paint: { 'fill-color': color },
    })
    const road = (
        id: string,
        road: StreetClass,
        under: boolean | null,
        color: string,
        width: number | ExpressionSpecification,
        zooms: { minzoom?: number; maxzoom?: number } = {},
    ): LayerSpecification => ({
        id,
        type: 'line',
        ...from('transportation'),
        ...zooms,
        filter: [
            'all',
            isLine,
            ofClass(...SCHEMA_CLASSES[road]),
            ...(under === null ? [] : [under ? inTunnel : (['!', inTunnel] as ExpressionSpecification)]),
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': color, 'line-width': width },
    })
    const wide = {
        path: grown(1.2, 13, 1, 20, 10),
        street: grown(1.55, 13, 1.8, 20, 20),
        main: grown(1.3, 10, 2, 20, 20),
        mainCasing: grown(1.3, 10, 3, 20, 23),
        motorway: grown(1.4, 6, 1.3, 20, 30),
        motorwayCasing: grown(1.4, 6, 3, 20, 40),
    }
    const { casing, tunnel } = palette
    const roads: LayerSpecification[] = [
        road('tunnel-path', 'path', true, palette.path, wide.path, { minzoom: 13 }),
        road('tunnel-street', 'street', true, tunnel, wide.street, { minzoom: 11 }),
        road('tunnel-main-casing', 'main', true, casing, wide.mainCasing, { minzoom: 11 }),
        road('tunnel-main', 'main', true, tunnel, wide.main, { minzoom: 11 }),
        road('tunnel-motorway-casing', 'motorway', true, casing, wide.motorwayCasing, { minzoom: 6 }),
        road('tunnel-motorway', 'motorway', true, tunnel, wide.motorway, { minzoom: 6 }),
        // Every casing is below every road, so roads that meet run into each other.
        road('road-main-casing', 'main', false, casing, wide.mainCasing, { minzoom: 11 }),
        road('road-motorway-casing', 'motorway', false, casing, wide.motorwayCasing, { minzoom: 6 }),
        road('road-path', 'path', false, palette.path, wide.path, { minzoom: 13 }),
        road('road-street', 'street', false, palette.street, wide.street, { minzoom: 11 }),
        road('road-main-far', 'main', null, palette.street, 2, { maxzoom: 11 }),
        road('road-main', 'main', false, palette.road, wide.main, { minzoom: 11 }),
        road('road-motorway-far', 'motorway', null, palette.street, 1.3, { maxzoom: 6 }),
        road('road-motorway', 'motorway', false, palette.road, wide.motorway, { minzoom: 6 }),
    ]
    const onLand: ExpressionSpecification[] = [isLine, ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1]]
    const border = (id: string, levels: ExpressionSpecification, width: ExpressionSpecification, dash?: number[]): LayerSpecification => ({
        id,
        type: 'line',
        ...from('boundary'),
        filter: ['all', ...onLand, levels],
        layout: { 'line-join': 'round' },
        paint: { 'line-color': palette.border, 'line-width': width, ...(dash !== undefined && { 'line-dasharray': dash }) },
    })
    const halo = { 'text-halo-color': palette.ground, 'text-halo-width': 1.2 * labelScale }
    const streetNames = (['path', 'street', 'main', 'motorway'] as const).map((kind): LayerSpecification => ({
        id: `street-name-${kind}`,
        type: 'symbol',
        ...from('transportation_name'),
        minzoom: NAMED_FROM[kind],
        filter: ['all', isLine, ofClass(...SCHEMA_CLASSES[kind])],
        layout: {
            'symbol-placement': 'line',
            'symbol-spacing': 320,
            'text-field': SAID_NAME,
            'text-font': fonts(family),
            'text-size': grown(1, 12, 11, 16, 13),
            'text-max-angle': 30,
            'text-padding': 4,
        },
        paint: { 'text-color': palette.quiet, ...halo },
    }))
    const placeNames = PLACES.map(({ id, filter, zooms: [minzoom, maxzoom], size, bold, part }): LayerSpecification => ({
        id: `town-name-${id}`,
        type: 'symbol',
        ...from('place'),
        minzoom,
        maxzoom,
        filter: ['all', ['==', ['geometry-type'], 'Point'], filter],
        layout: {
            'symbol-sort-key': ['coalesce', ['get', 'rank'], 99],
            'text-field': SAID_NAME,
            'text-font': fonts(family, bold),
            'text-size': size,
            'text-max-width': 8,
            ...(part === true && { 'text-transform': 'uppercase' as const }),
        },
        paint: { 'text-color': part === true ? palette.quiet : palette.ink, ...halo },
    }))
    const notUnder: FilterSpecification = ['!', inTunnel]
    const layers: LayerSpecification[] = tiled
        ? [
              area('park', 'park', palette.park),
              area('grass', 'landcover', palette.park, ['==', ['get', 'subclass'], 'park']),
              area('wood', 'landcover', palette.wood, ofClass('wood')),
              area('water', 'water', palette.water, notUnder),
              {
                  id: 'stream',
                  type: 'line',
                  ...from('waterway'),
                  filter: ['all', isLine, notUnder],
                  layout: { 'line-cap': 'round', 'line-join': 'round' },
                  paint: { 'line-color': palette.water, 'line-width': grown(1.3, 10, 0.8, 20, 8) },
              },
              ...roads,
              border(
                  'border-region',
                  ['all', ['>=', ['get', 'admin_level'], 3], ['<=', ['get', 'admin_level'], 6]],
                  grown(1, 7, 0.8, 11, 1.5),
                  [3, 2],
              ),
              border('border-country', ['==', ['get', 'admin_level'], 2], grown(1, 3, 1, 12, 2.5)),
              ...streetNames,
              ...placeNames,
          ]
        : [...roads, ...streetNames]
    return { version: 8, sources: { [STREET_SOURCE_ID]: held }, layers }
}
