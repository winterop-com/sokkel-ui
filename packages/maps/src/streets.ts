import type { Credit } from './basemap'
import type { LngLat } from './geometry'

/** The class of a street, from the plainest to the largest. */
export type StreetClass = 'path' | 'street' | 'main' | 'motorway'

/** One street of the app, or a piece of one. */
export interface Street {
    /**
     * `path` is for pedestrians. `street` is a minor street, a service road or a track. `main` is a road for
     * traffic through a town or between towns.
     */
    road: StreetClass
    /** The positions of the street, in order. */
    line: readonly LngLat[]
    /** The name, written along the street. Pieces that meet and have the same name are named as one street. */
    name?: string
    /** Whether the street is in a tunnel, below all other streets. */
    tunnel?: boolean
}

/** The credits of a street map. At least one is necessary. */
export type StreetCredits = readonly [Credit, ...Credit[]]

/**
 * The source of a street map: vector tiles, or the streets that the app has.
 *
 * - `tiles` is the URL of a TileJSON document, or URL templates in the `{z}/{x}/{y}` form. The tiles are Mapbox
 *   Vector Tiles in the OpenMapTiles schema.
 * - `streets` are lines, without a server. A map can show a full city of them. Give the map the same array on
 *   each render, because a new array is drawn again.
 */
export type StreetMap =
    | {
          tiles: string | readonly string[]
          /** The zoom of the deepest tiles, when `tiles` is a list of templates. The default is 14. */
          maxZoom?: number
          streets?: undefined
          credits: StreetCredits
      }
    | { streets: readonly Street[]; tiles?: undefined; credits: StreetCredits }

/** The id of the source of a street map. */
export const STREET_SOURCE_ID = 'street-map'

const keys = new WeakMap<readonly Street[], number>()
let nextKey = 0

/** A key for the source of a street map. A new array of streets has a new key. */
export function streetKey(source: StreetMap): string {
    if (source.tiles !== undefined) return `streets:${[source.tiles].flat().join(' ')}`
    let key = keys.get(source.streets)
    if (key === undefined) {
        key = nextKey
        nextKey += 1
        keys.set(source.streets, key)
    }
    return `streets:${String(key)}`
}
