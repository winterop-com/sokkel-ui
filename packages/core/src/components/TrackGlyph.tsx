'use client'

import { cn } from '../lib/cn'
import { TRACK_COLORS, TRACK_NAMES_PART, TRACK_OUTLINES, type TrackAffiliation, type TrackKind, type TrackNameWords } from '../lib/tracks'
import { useWords } from '../lib/words'

export type { TrackAffiliation, TrackKind } from '../lib/tracks'

/** The size of a glyph: 14px beside small text, 16px in a line of text, 20px at the start of a card. */
export type TrackGlyphSize = 'sm' | 'md' | 'lg'

const SIZE: Record<TrackGlyphSize, string> = { sm: 'size-3.5', md: 'size-4', lg: 'size-5' }

export interface TrackGlyphProps {
    kind: TrackKind
    /** Gives the glyph the color of the affiliation's token. Without it, the glyph has the color of the text. */
    affiliation?: TrackAffiliation
    /** The direction of the glyph, in degrees from north. The default is north. A sensor never turns. */
    heading?: number
    size?: TrackGlyphSize
    /**
     * Names the glyph as an image ("Hostile vessel"). With `true`, the name is its affiliation and
     * kind from the words. Without it, the glyph is only a decoration, for use beside words that
     * already tell it.
     */
    label?: string | boolean
    words?: Partial<TrackNameWords>
    className?: string
}

/**
 * The type of a track, with the look that it has on the map. The shape is that of its kind, filled
 * in the color of its affiliation and turned to its heading. Thus a list, a card and a line between
 * two things show a track as the map does.
 *
 * - a hull, an arrowhead, or a box with a point
 * - a ring around a dot for a sensor
 * - a body between two panels for a satellite
 * - a triangle for all other kinds
 */
export function TrackGlyph({ kind, affiliation, heading, size = 'md', label, words: given, className }: TrackGlyphProps) {
    const words = useWords(TRACK_NAMES_PART, given)
    const named =
        label === true
            ? affiliation === undefined
                ? words[kind]
                : `${words[affiliation]} ${words[kind].toLowerCase()}`
            : label || undefined
    const turn = kind === 'sensor' || heading === undefined || !Number.isFinite(heading) ? undefined : `rotate(${String(heading)} 24 24)`
    return (
        <svg
            viewBox="0 0 48 48"
            role={named === undefined ? undefined : 'img'}
            aria-label={named}
            aria-hidden={named === undefined || undefined}
            data-kind={kind}
            data-affiliation={affiliation}
            className={cn('shrink-0', SIZE[size], className)}
            style={{ color: affiliation === undefined ? undefined : TRACK_COLORS[affiliation] }}
        >
            <g transform={turn}>
                {kind === 'sensor' ? (
                    <>
                        <circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" strokeWidth="5" />
                        <circle cx="24" cy="24" r="4.5" fill="currentColor" />
                    </>
                ) : (
                    <polygon points={TRACK_OUTLINES[kind].map(([x, y]) => `${String(x)},${String(y)}`).join(' ')} fill="currentColor" />
                )}
            </g>
        </svg>
    )
}
