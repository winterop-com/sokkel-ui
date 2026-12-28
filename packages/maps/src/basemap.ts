import type { FeatureCollection, LineString } from 'geojson'
import type { LayerSpecification, RasterLayerSpecification, RasterSourceSpecification, StyleSpecification } from 'maplibre-gl'

import { STREET_SOURCE_ID, streetKey, type StreetMap } from './streets'

/** One credit that a tile host requires: its words, and the page to which they link. */
export interface Credit {
    label: string
    href?: string
}

/**
 * The map below the data. The background also shows where a tile is missing or fails.
 *
 * - The place names of a vector `style` are above the data, and its other layers are below the data.
 * - Raster `tiles` are below the data.
 * - `geometry` is land with its borders, from outlines that the app already has. It uses no network.
 * - A `streetMap` is a quiet map of streets in the token colors, from vector tiles or from the app's own streets.
 * - A basemap without `style`, `tiles`, `geometry` and `streetMap` is only a background in the token colors. It uses no
 *   network.
 */
export interface Basemap {
    id: string
    name: string
    /** The URL of a MapLibre style document. */
    style?: string
    /** URL templates for raster tiles, in the `{z}/{x}/{y}` form. */
    tiles?: string[]
    /**
     * A quiet map of streets, for zoom 10 to 17: water, green areas, streets, borders and names. It has one look,
     * made of the card and foreground colors, and its names use the font of the page. It follows the scheme of
     * the page. With the `tone` `dark`, it is always dark. Its credits always show.
     */
    streetMap?: StreetMap
    /**
     * Outlines that show as land in the token colors, with the borders between them. The background is the
     * sea. An example is `loadWorld` from `world`, which `WORLD_BASEMAP` draws. The outlines load when the
     * basemap is first drawn.
     */
    geometry?: () => Promise<FeatureCollection>
    /**
     * More detailed outlines that replace `geometry` from a zoom. An example is `loadWorldDetail`, with
     * coasts for the scale of a region. They load when the map first zooms in that far. Thus a map that stays
     * at the scale of a continent never loads them.
     */
    detail?: BasemapDetail
    /**
     * A small image of the basemap for the switcher. It is the address of the image, or a function that loads
     * it. With a function, a page on which nobody opens the switcher loads no preview.
     */
    preview?: string | (() => Promise<string>)
    /**
     * Whether the basemap is light or dark. In the dark scheme, light raster tiles are dimmed. In a scheme
     * that does not match the basemap, the place names of a style keep the style's own colors.
     */
    tone?: 'light' | 'dark'
    /** The credits that the hosts require. They show in the corner of the map while it draws the basemap. */
    attribution?: Credit[]
    tileSize?: number
    maxZoom?: number
}

/** The more detailed outlines of a geometry basemap, and the zoom from which they show. */
export interface BasemapDetail {
    geometry: () => Promise<FeatureCollection>
    zoom: number
}

/** Two basemaps. The map chooses one by the color scheme of the document, until the user chooses a basemap. */
export interface SchemeBasemaps {
    light: Basemap
    dark: Basemap
}

/** Only the background in the token colors, without tiles and without a network. */
export const BLANK_BASEMAP: Basemap = { id: 'blank', name: 'Blank' }

const OPENFREEMAP_CREDITS: Credit[] = [
    { label: 'OpenFreeMap', href: 'https://openfreemap.org' },
    { label: '© OpenMapTiles', href: 'https://www.openmaptiles.org/' },
    { label: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' },
]

/** A light street map from OpenStreetMap data. Its place names are above the data. */
export const LIGHT_BASEMAP: Basemap = {
    id: 'light',
    name: 'Light',
    style: 'https://tiles.openfreemap.org/styles/positron',
    tone: 'light',
    preview: () => import('./previews/light.jpg').then((image) => image.default),
    attribution: OPENFREEMAP_CREDITS,
}

/** A dark street map for the dark scheme. Its place names are above the data. */
export const DARK_BASEMAP: Basemap = {
    id: 'dark',
    name: 'Dark',
    style: 'https://tiles.openfreemap.org/styles/dark',
    tone: 'dark',
    preview: () => import('./previews/dark.jpg').then((image) => image.default),
    attribution: OPENFREEMAP_CREDITS,
}

/** A street map in color, with roads, water, parks and buildings. */
export const STREETS_BASEMAP: Basemap = {
    id: 'streets',
    name: 'Streets',
    style: 'https://tiles.openfreemap.org/styles/liberty',
    tone: 'light',
    preview: () => import('./previews/streets.jpg').then((image) => image.default),
    attribution: OPENFREEMAP_CREDITS,
}

/**
 * A quiet street map in the colors and the font of the theme, light or dark with the page. The data is that of
 * `LIGHT_BASEMAP`, without its style and its font server. For a map that is always dark, add `tone: 'dark'` to
 * a copy of it.
 */
export const QUIET_BASEMAP: Basemap = {
    id: 'quiet',
    name: 'Quiet',
    streetMap: {
        tiles: 'https://tiles.openfreemap.org/planet',
        credits: [
            { label: 'OpenFreeMap', href: 'https://openfreemap.org' },
            { label: '© OpenMapTiles', href: 'https://www.openmaptiles.org/' },
            { label: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' },
        ],
    },
}

/**
 * NASA's Blue Marble mosaic without clouds. The images are in the public domain, and are sharp to
 * approximately the scale of a region.
 */
export const SATELLITE_BASEMAP: Basemap = {
    id: 'satellite',
    name: 'Satellite',
    tiles: [
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
    ],
    preview: () => import('./previews/satellite.jpg').then((image) => image.default),
    attribution: [
        { label: 'NASA Blue Marble', href: 'https://earthobservatory.nasa.gov/features/BlueMarble' },
        {
            label: 'NASA GIBS',
            href: 'https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api',
        },
    ],
    tone: 'dark',
    maxZoom: 8,
}

/** Whether a basemap choice is a light and dark pair. */
export function isSchemeBasemaps(choice: Basemap | SchemeBasemaps): choice is SchemeBasemaps {
    return 'light' in choice && 'dark' in choice
}

/** The basemap of a choice for a color scheme. */
export function resolveBasemap(choice: Basemap | SchemeBasemaps, dark: boolean): Basemap {
    if (!isSchemeBasemaps(choice)) return choice
    return dark ? choice.dark : choice.light
}

/** The street map for the color scheme of the document: light or dark. */
export const SCHEME_BASEMAPS: SchemeBasemaps = { light: LIGHT_BASEMAP, dark: DARK_BASEMAP }

/** All basemaps of the library, in the order of a switcher. */
export const BASEMAPS: Basemap[] = [LIGHT_BASEMAP, DARK_BASEMAP, STREETS_BASEMAP, SATELLITE_BASEMAP, BLANK_BASEMAP]

/** The id of the background layer below all other layers. */
export const GROUND_LAYER_ID = 'wui-ground'

/** The id of the raster tiles, as a source and as a layer. */
export const TILES_LAYER_ID = 'wui-tiles'

/** The id of the veil in the background color, which fades the basemap toward the background. */
export const VEIL_LAYER_ID = 'wui-veil'

/** The id of the graticule, as a source and as a layer. */
export const GRATICULE_LAYER_ID = 'wui-graticule'

/** The id of the land of a geometry basemap, as a source and as a layer. */
export const LAND_LAYER_ID = 'wui-land'

/** The id of the borders between the land areas of a geometry basemap. */
export const BORDER_LAYER_ID = 'wui-land-border'

/** The id of the more detailed land of a geometry basemap from its detail zoom, as a source and as a layer. */
export const LAND_DETAIL_LAYER_ID = 'wui-land-detail'

/** The id of the borders between the more detailed land areas of a geometry basemap. */
export const BORDER_DETAIL_LAYER_ID = 'wui-land-detail-border'

/** The layers a basemap brings, which a basemap change replaces; every other `wui-` layer is the map's own. */
const BASEMAP_IDS = new Set([
    GROUND_LAYER_ID,
    TILES_LAYER_ID,
    VEIL_LAYER_ID,
    LAND_LAYER_ID,
    BORDER_LAYER_ID,
    LAND_DETAIL_LAYER_ID,
    BORDER_DETAIL_LAYER_ID,
])

/** Whether a layer or source belongs to a basemap, and not to the map itself. */
export const isBasemapLayer = (id: string): boolean => BASEMAP_IDS.has(id)

type RasterPaint = NonNullable<RasterLayerSpecification['paint']>

/** Whether a basemap draws tiles or a style from a server on top of the background. */
export function hasTiles(basemap: Basemap): boolean {
    return (
        basemap.style !== undefined || (basemap.tiles !== undefined && basemap.tiles.length > 0) || basemap.streetMap?.tiles !== undefined
    )
}

/** The credits that show in the corner of the map while it draws a basemap. */
export function basemapCredits(basemap: Basemap): readonly Credit[] {
    const credits = basemap.attribution ?? basemap.streetMap?.credits ?? []
    return hasTiles(basemap) || basemap.geometry !== undefined || basemap.streetMap !== undefined ? credits : []
}

/**
 * Whether the place names of a basemap have the token colors of the scheme. This is so when the basemap and
 * the scheme are both dark or both light, or when the basemap gives no tone. A dark basemap in the light
 * scheme keeps its own names, light with a dark halo, as the style drew them for its background. A light
 * basemap in the dark scheme also keeps its own.
 */
export function inksLabels(basemap: Basemap, dark: boolean): boolean {
    return basemap.tone === undefined || (basemap.tone === 'dark') === dark
}

/**
 * Whether the map uses the dark scheme while the page uses the light scheme. This is so on a dark basemap.
 * The labels, chips and controls of the map are then as legible on it as the place names. A light basemap in
 * the dark scheme is dimmed to a dark background, so it keeps the scheme of the page.
 */
export function darkGround(basemap: Basemap, dark: boolean): boolean {
    return !dark && basemap.tone === 'dark'
}

/** A raster source for tile URLs. */
export function rasterSource(basemap: Basemap, tiles: string[]): RasterSourceSpecification {
    return { type: 'raster', tiles, tileSize: basemap.tileSize ?? 256, maxzoom: basemap.maxZoom ?? 19 }
}

/** The paint of raster tiles. In the dark scheme, light tiles are dimmed to a dark background. */
export function rasterPaint(basemap: Basemap, dark: boolean): RasterPaint {
    const dimmed = dark && basemap.tone === 'light'
    return {
        'raster-saturation': dimmed ? -0.55 : 0,
        'raster-contrast': dimmed ? -0.25 : 0,
        'raster-brightness-min': 0,
        'raster-brightness-max': dimmed ? 0.38 : 1,
        'raster-opacity': dimmed ? 0.8 : 1,
        'raster-fade-duration': 0,
    }
}

/** The style of a basemap without a style document: its raster tiles, or only the background. */
export function rasterStyle(basemap: Basemap, dark: boolean): StyleSpecification {
    if (basemap.tiles === undefined || basemap.tiles.length === 0) return { version: 8, sources: {}, layers: [] }
    return {
        version: 8,
        sources: { [TILES_LAYER_ID]: rasterSource(basemap, basemap.tiles) },
        layers: [{ id: TILES_LAYER_ID, type: 'raster', source: TILES_LAYER_ID, paint: rasterPaint(basemap, dark) }],
    }
}

/**
 * The style of a geometry basemap: its outlines as land in `land`, with borders in `border`, on top of the
 * background. With `detail`, more detailed outlines replace them from `detail.zoom`.
 */
export function geometryStyle(
    data: FeatureCollection,
    { land, border }: { land: string; border: string },
    detail?: { data: FeatureCollection; zoom: number },
): StyleSpecification {
    const layers = (source: string, fill: string, line: string, zooms: { minzoom?: number; maxzoom?: number }): LayerSpecification[] => [
        { id: fill, type: 'fill', source, ...zooms, paint: { 'fill-color': land } },
        {
            id: line,
            type: 'line',
            source,
            ...zooms,
            layout: { 'line-join': 'round' },
            paint: { 'line-color': border, 'line-width': 0.6 },
        },
    ]
    if (detail === undefined)
        return {
            version: 8,
            sources: { [LAND_LAYER_ID]: { type: 'geojson', data } },
            layers: layers(LAND_LAYER_ID, LAND_LAYER_ID, BORDER_LAYER_ID, {}),
        }
    return {
        version: 8,
        sources: {
            [LAND_LAYER_ID]: { type: 'geojson', data },
            [LAND_DETAIL_LAYER_ID]: { type: 'geojson', data: detail.data },
        },
        layers: [
            ...layers(LAND_LAYER_ID, LAND_LAYER_ID, BORDER_LAYER_ID, { maxzoom: detail.zoom }),
            ...layers(LAND_DETAIL_LAYER_ID, LAND_DETAIL_LAYER_ID, BORDER_DETAIL_LAYER_ID, { minzoom: detail.zoom }),
        ],
    }
}

/** A key for the source of a basemap's style. With it, the map can tell a new basemap from a new draw of the same one. */
export function basemapKey(basemap: Basemap): string {
    if (basemap.style !== undefined) return basemap.style
    if (basemap.tiles !== undefined && basemap.tiles.length > 0) return basemap.tiles.join(' ')
    if (basemap.streetMap !== undefined) return streetKey(basemap.streetMap)
    return basemap.geometry === undefined ? '' : `geometry:${basemap.id}`
}

const styles = new Map<string, Promise<StyleSpecification>>()

/** A style document, loaded one time for each URL. */
export function loadStyle(url: string): Promise<StyleSpecification> {
    let pending = styles.get(url)
    if (pending === undefined) {
        pending = fetch(url).then((response) => {
            if (!response.ok) throw new Error(`The basemap style at ${url} answered ${response.status}.`)
            return response.json() as Promise<StyleSpecification>
        })
        pending.catch(() => styles.delete(url))
        styles.set(url, pending)
    }
    return pending
}

/** A size times `scale`: a number, or an expression's outputs, a zoom curve's stops each scaled. */
function scaledSize(value: unknown, scale: number): unknown {
    const times = (size: unknown) => (typeof size === 'number' ? size * scale : ['*', size, scale])
    if (typeof value === 'number') return value * scale
    if (Array.isArray(value)) {
        const [op, ...rest] = value as unknown[]
        if (op === 'interpolate' || op === 'interpolate-hcl' || op === 'interpolate-lab') {
            const [how, input, ...stops] = rest
            return [op, how, input, ...stops.map((stop, index) => (index % 2 === 1 ? times(stop) : stop))]
        }
        if (op === 'step') {
            const [input, ...stops] = rest
            return [op, input, ...stops.map((stop, index) => (index % 2 === 0 ? times(stop) : stop))]
        }
        return times(value)
    }
    if (typeof value === 'object' && value !== null && Array.isArray((value as { stops?: unknown }).stops)) {
        const curve = value as { stops: [unknown, unknown][] }
        return { ...curve, stops: curve.stops.map(([at, size]) => [at, typeof size === 'number' ? size * scale : size]) }
    }
    return value
}

/**
 * A label layer with its text and icons at `scale` times their size. When the layer sets no size, the text is
 * 16 and an icon is 1.
 */
export function scaleLabels(layer: LayerSpecification, scale: number): LayerSpecification {
    if (layer.type !== 'symbol' || scale === 1 || !(scale > 0)) return layer
    const layout = layer.layout ?? {}
    return {
        ...layer,
        layout: {
            ...layout,
            ...(layout['text-field'] !== undefined && { 'text-size': scaledSize(layout['text-size'] ?? 16, scale) }),
            ...(layout['icon-image'] !== undefined && { 'icon-size': scaledSize(layout['icon-size'] ?? 1, scale) }),
        },
    } as LayerSpecification
}

const isText = (layer: LayerSpecification) => layer.type === 'symbol' && layer.layout?.['text-field'] !== undefined

/** Whether a style has fonts for names: from a font server, or those of the page, as a street map has. */
export function writesNames(style: Pick<StyleSpecification, 'glyphs' | 'sources'>): boolean {
    return style.glyphs !== undefined || STREET_SOURCE_ID in style.sources
}

/**
 * The style of a basemap, with the map's own layers from the style before it. From the bottom, the order is:
 *
 * 1. the background
 * 2. the basemap's own layers
 * 3. a veil that fades them
 * 4. the layers of the map
 * 5. the labels of the basemap
 *
 * The place names have the foreground color with a halo in the background color, so that they are legible on
 * any data color. With `inked` set to false, they keep the basemap's own colors. `labelScale` sets the size
 * of the basemap's text and icons. On a wall display, its names are then legible from as far as the other
 * text. The projection and the sky of the style before stay, so a globe stays a globe with a new basemap.
 */
export function composeStyle(
    basemap: StyleSpecification,
    previous: StyleSpecification | undefined,
    {
        ground,
        ink,
        opacity,
        visible,
        inked = true,
        labelScale = 1,
    }: { ground: string; ink: string; opacity: number; visible: boolean; inked?: boolean; labelScale?: number },
): StyleSpecification {
    const own = (id: string) => id.startsWith('wui-') && !BASEMAP_IDS.has(id)
    // Text needs the basemap's fonts; a layer of names waits for a basemap that has them.
    const carried = previous?.layers.filter((layer) => own(layer.id) && (writesNames(basemap) || !isText(layer))) ?? []
    const carriedSources = Object.fromEntries(Object.entries(previous?.sources ?? {}).filter(([id]) => own(id)))
    const visibility = visible ? 'visible' : 'none'
    const hide = (layer: LayerSpecification) => ({ ...layer, layout: { ...layer.layout, visibility } }) as LayerSpecification
    const under = basemap.layers
        .filter((layer) => layer.type !== 'symbol')
        .map((layer) => (layer.type === 'background' ? layer : hide(layer)))
    const labels = basemap.layers
        .filter((layer) => layer.type === 'symbol')
        .map(hide)
        .map((layer) =>
            inked && layer.type === 'symbol' && layer.id.startsWith('place')
                ? {
                      ...layer,
                      paint: {
                          ...layer.paint,
                          'text-color': ink,
                          'text-halo-color': ground,
                          'text-halo-width': 1.4,
                          'text-halo-blur': 0.4,
                      },
                  }
                : layer,
        )
        .map((layer) => scaleLabels(layer, labelScale))
    return {
        ...basemap,
        projection: previous?.projection ?? basemap.projection,
        sky: previous?.sky ?? basemap.sky,
        sources: { ...basemap.sources, ...carriedSources },
        layers: [
            { id: GROUND_LAYER_ID, type: 'background', paint: { 'background-color': ground } },
            ...under,
            {
                id: VEIL_LAYER_ID,
                type: 'background',
                paint: { 'background-color': ground, 'background-opacity': visible ? 1 - opacity : 1 },
            },
            ...carried,
            ...labels,
        ],
    }
}

/** The basemap layer below which the map's own layers go. It is the first layer with place names, if there is one. */
export function labelAnchor(map: { getLayersOrder(): string[]; getLayer(id: string): { type: string } | undefined }): string | undefined {
    return map.getLayersOrder().find((id) => !id.startsWith('wui-') && map.getLayer(id)?.type === 'symbol')
}

/** Meridians and parallels every `step` degrees, with sufficient points to curve on a globe. */
export function graticule(step = 15): FeatureCollection<LineString> {
    const range = (from: number, to: number, by: number) =>
        Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, index) => from + index * by)
    const meridians = range(-180, 180 - step, step).map((lng) => range(-80, 80, 5).map((lat) => [lng, lat]))
    const parallels = range(-75, 75, step).map((lat) => range(-180, 180, 5).map((lng) => [lng, lat]))
    return {
        type: 'FeatureCollection',
        features: [...meridians, ...parallels].map((coordinates) => ({
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates },
        })),
    }
}
