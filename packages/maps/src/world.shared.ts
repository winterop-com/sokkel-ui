import type { Basemap } from './basemap'
import type { WorldGeometry } from './world'

let pending: Promise<WorldGeometry> | undefined

let world: WorldGeometry | undefined

/**
 * The world's countries the package carries: Natural Earth's 1:110m Admin 0 countries (public
 * domain), each feature's id its ISO 3166-1 alpha-3 code (`NOR`, `BRA`), or Natural Earth's own
 * code for a country with none (`KOS`), with its English `name`. Fetched the first time it is asked
 * for and shared after, so a page that never draws countries carries none of it. At this scale the
 * smallest countries, such as Singapore, are left out, and so is Antarctica, which Mercator stretches across the map.
 */
export function loadWorld(): Promise<WorldGeometry> {
    pending ??= import('./data/countries-110m.json').then(
        (module) => {
            world = module.default as WorldGeometry
            return world
        },
        (error: unknown) => {
            pending = undefined
            throw error
        },
    )
    return pending
}

let pendingDetail: Promise<WorldGeometry> | undefined

/**
 * The same countries finer, for a region's scale: Natural Earth's 1:50m Admin 0 countries (public
 * domain), with their coasts' bays, fjords and islands, keyed and named as `loadWorld`'s. About
 * 1.4 MB, so fetched only the first time it is asked for, as `WORLD_BASEMAP` asks once the map is
 * zoomed in past a continent's scale.
 */
export function loadWorldDetail(): Promise<WorldGeometry> {
    pendingDetail ??= import('./data/countries-50m.json').then(
        (module) => module.default as WorldGeometry,
        (error: unknown) => {
            pendingDetail = undefined
            throw error
        },
    )
    return pendingDetail
}

/** The zoom from which `WORLD_BASEMAP` draws the finer coasts: about a large country's scale. */
export const WORLD_DETAIL_ZOOM = 3.5

/**
 * The world's countries drawn as land in the token colors, with their borders, from the geometry
 * the package carries: a basemap with no tile server, which works offline. Zoomed in to a region,
 * it draws the finer coasts of `loadWorldDetail`, fetched then. Give it to `MapView` as
 * `fallbackBasemap`, to draw when the street map cannot be fetched, or offer it as a basemap.
 */
export const WORLD_BASEMAP: Basemap = {
    id: 'world',
    name: 'World',
    geometry: loadWorld,
    detail: { geometry: loadWorldDetail, zoom: WORLD_DETAIL_ZOOM },
}

/** The world's geometry, once it has loaded. */
export function loadedWorld(): WorldGeometry | undefined {
    return world
}
