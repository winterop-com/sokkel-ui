import type { Basemap } from './basemap'
import type { WorldGeometry } from './world'

let pending: Promise<WorldGeometry> | undefined

let world: WorldGeometry | undefined

/**
 * The countries of the world from the package: Natural Earth's 1:110m Admin 0 countries (public domain). The
 * id of each feature is its ISO 3166-1 alpha-3 code (`NOR`, `BRA`), or Natural Earth's own code for a country
 * that has none (`KOS`). Each feature has an English `name`.
 *
 * The geometry loads on the first request, and all users share it. Thus a page that never draws countries
 * does not load it. At this scale, the data does not include the smallest countries, such as Singapore. It
 * also does not include Antarctica, because Mercator stretches it across the map.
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
 * The same countries in more detail, for the scale of a region: Natural Earth's 1:50m Admin 0 countries
 * (public domain). Their coasts have bays, fjords and islands, and the ids and names are those of
 * `loadWorld`.
 *
 * The data is approximately 1.4 MB, so it loads only on the first request. `WORLD_BASEMAP` requests it when
 * the map is zoomed in past the scale of a continent.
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

/** The zoom from which `WORLD_BASEMAP` draws the more detailed coasts. It is approximately the scale of a large country. */
export const WORLD_DETAIL_ZOOM = 3.5

/**
 * The countries of the world as land in the token colors, with their borders, from the geometry in the
 * package. This basemap has no tile server and works offline. When the map zooms in to a region, it loads and
 * draws the more detailed coasts of `loadWorldDetail`.
 *
 * Give it to `MapView` as `fallbackBasemap`, to draw when the street map is not available, or offer it as a
 * basemap.
 */
export const WORLD_BASEMAP: Basemap = {
    id: 'world',
    name: 'World',
    geometry: loadWorld,
    detail: { geometry: loadWorldDetail, zoom: WORLD_DETAIL_ZOOM },
}

/** The geometry of the world, after it has loaded. */
export function loadedWorld(): WorldGeometry | undefined {
    return world
}
