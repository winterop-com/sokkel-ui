import { distance, bearing, greatCircle } from './geodesy'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { LngLat } from './geometry'
import type { FeatureCollection, Feature } from 'geojson'
import type { MapRulerWords, Measurement } from './MapRuler'

export const MAP_RULER_WORDS: MapRulerWords = {
    measure: 'Measure a distance',
    measured: (distance, bearing) => `${distance} · ${bearing}`,
}

/** Where a catalog holds a ruler's words, and the arguments its phrases name. */
export const MAP_RULER_PART: WordsPart<MapRulerWords> = {
    id: 'mapRuler',
    words: MAP_RULER_WORDS,
    args: { measured: 'distance bearing' },
}

/** A ruler's phrases as ICU messages in English, for the catalog. */
export const MAP_RULER_MESSAGES: WordMessages<MapRulerWords> = {
    measured: '{distance} · {bearing}',
}

/** The measurement between two points. */
export function measure(from: LngLat, to: LngLat): Measurement {
    return { from, to, meters: distance(from, to), bearing: bearing(from, to) }
}

/** The line of the ruler along the great circle, and its two ends as points. */
export function rulerShape(from: LngLat, to: LngLat | null): FeatureCollection {
    const ends: Feature[] = [from, ...(to === null ? [] : [to])].map((at) => ({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: at },
    }))
    if (to === null) return { type: 'FeatureCollection', features: ends }
    return {
        type: 'FeatureCollection',
        features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: greatCircle(from, to, 48) } }, ...ends],
    }
}
