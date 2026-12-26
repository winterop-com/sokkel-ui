import type { WordsPart } from './words'

/** The side of a track: friend, hostile, neutral, not known yet, or waiting for a decision. */
export type TrackAffiliation = 'friend' | 'hostile' | 'neutral' | 'unknown' | 'pending'

/** The type of a track, which sets its glyph. */
export type TrackKind = 'vessel' | 'aircraft' | 'vehicle' | 'sensor' | 'satellite' | 'other'

/** Every affiliation, in the order of the groups in a list and of the items in a menu. */
export const TRACK_AFFILIATIONS: readonly TrackAffiliation[] = ['friend', 'hostile', 'neutral', 'unknown', 'pending']

/** Every kind, in the order of a filter. */
export const TRACK_KINDS: readonly TrackKind[] = ['vessel', 'aircraft', 'vehicle', 'sensor', 'satellite', 'other']

/** The color of each affiliation. Each one is a token (`--track-friend`), so that a theme can change it. */
export const TRACK_COLORS: Readonly<Record<TrackAffiliation, string>> = {
    friend: 'var(--track-friend)',
    hostile: 'var(--track-hostile)',
    neutral: 'var(--track-neutral)',
    unknown: 'var(--track-unknown)',
    pending: 'var(--track-pending)',
}

/**
 * The glyph of each kind, pointing north, as the points of its outline in a square of 48. A map
 * draws its tracks with the same shapes. A sensor has no outline, because it is a ring around a
 * dot.
 */
export const TRACK_OUTLINES: Readonly<Record<Exclude<TrackKind, 'sensor'>, readonly (readonly [number, number])[]>> = {
    // A hull: a pointed bow, straight sides and a narrower stern.
    vessel: [
        [24, 4],
        [35, 17],
        [35, 37],
        [30, 44],
        [18, 44],
        [13, 37],
        [13, 17],
    ],
    // An arrowhead with a notched tail.
    aircraft: [
        [24, 4],
        [41, 43],
        [24, 34],
        [7, 43],
    ],
    // A box with a point on its front.
    vehicle: [
        [24, 5],
        [31, 13],
        [36, 13],
        [36, 43],
        [12, 43],
        [12, 13],
        [17, 13],
    ],
    // A body with a pointed nose between two solar panels, each on a short arm.
    satellite: [
        [24, 4],
        [29, 11],
        [29, 22],
        [34, 22],
        [34, 16],
        [46, 16],
        [46, 32],
        [34, 32],
        [34, 26],
        [29, 26],
        [29, 40],
        [19, 40],
        [19, 26],
        [14, 26],
        [14, 32],
        [2, 32],
        [2, 16],
        [14, 16],
        [14, 22],
        [19, 22],
        [19, 11],
    ],
    // A plain triangle.
    other: [
        [24, 6],
        [40, 41],
        [8, 41],
    ],
}

/** The names of the affiliations and the kinds, for the card, the list and the glyph of a track. */
export type TrackNameWords = Record<TrackAffiliation | TrackKind, string>

export const TRACK_NAMES_WORDS: TrackNameWords = {
    friend: 'Friend',
    hostile: 'Hostile',
    neutral: 'Neutral',
    unknown: 'Unknown',
    pending: 'Pending',
    vessel: 'Vessel',
    aircraft: 'Aircraft',
    vehicle: 'Vehicle',
    sensor: 'Sensor',
    satellite: 'Satellite',
    other: 'Other',
}

/** Where a catalog holds the names of the affiliations and kinds. */
export const TRACK_NAMES_PART: WordsPart<TrackNameWords> = { id: 'trackNames', words: TRACK_NAMES_WORDS }

/** Whether a value is the name of an affiliation. */
export function isTrackAffiliation(value: string): value is TrackAffiliation {
    return (TRACK_AFFILIATIONS as readonly string[]).includes(value)
}
