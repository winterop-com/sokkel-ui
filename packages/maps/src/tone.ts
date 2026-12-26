import type { ExpressionSpecification } from 'maplibre-gl'

import type { TrackAffiliation } from './TrackLayer'

/**
 * The color of an overlay on a map. It is that of a track affiliation, so that a zone, a sensor's cover or a
 * link shows the side that it belongs to. `primary` is for the things of the app itself, such as the area
 * that it serves. `plain` is for the things that belong to no side.
 */
export type MapTone = TrackAffiliation | 'primary' | 'plain'

/** All tones, in the order of a legend. */
export const MAP_TONES: readonly MapTone[] = ['friend', 'hostile', 'neutral', 'unknown', 'pending', 'primary', 'plain']

/** The color of each tone: the tokens of the affiliations, the primary token, and the muted foreground for plain. */
export const MAP_TONE_COLORS: Record<MapTone, string> = {
    friend: 'var(--track-friend)',
    hostile: 'var(--track-hostile)',
    neutral: 'var(--track-neutral)',
    unknown: 'var(--track-unknown)',
    pending: 'var(--track-pending)',
    primary: 'var(--primary)',
    plain: 'var(--muted-foreground)',
}

/** The feature property that contains the tone of each feature. */
export const TONE_PROPERTY = 'tone'

/** A `match` expression on the tone property. It gives the color of each tone, and the plain color for an unknown tone. */
export function toneColor(colors: Record<MapTone, string>): ExpressionSpecification {
    return [
        'match',
        ['get', TONE_PROPERTY],
        ...MAP_TONES.flatMap((tone) => [tone, colors[tone]]),
        colors.plain,
    ] as unknown as ExpressionSpecification
}

/** The given tone, or plain for an unknown tone. */
export function toneOf(tone: string | undefined): MapTone {
    return (MAP_TONES as readonly string[]).includes(tone ?? '') ? (tone as MapTone) : 'plain'
}
