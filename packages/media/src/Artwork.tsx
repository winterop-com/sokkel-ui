'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { ARTWORK_HUES, COVER_INKS, coverFor, coverShapes, type ArtworkCover, type ArtworkMotif } from './cover-seed'

export { coverArtwork, ARTWORK_HUES, ARTWORK_MOTIFS, coverFor, seedHash } from './Artwork.shared'

export type { ArtworkCover, ArtworkHue, ArtworkMotif } from './cover-seed'
export type { MediaSessionDrawing } from './media-session'

export interface ArtworkProps {
    /** The address of the picture. The drawn cover shows until the picture has loaded, and stays if the picture fails. */
    src?: string
    /**
     * The description of the picture, for a screen reader. Without it, the artwork is hidden from a screen
     * reader, because the title beside it gives the same information.
     */
    alt?: string
    /** The motif and the two hues of the drawn cover. Without it, they come from `seed`. */
    cover?: ArtworkCover
    /**
     * A stable id that sets the drawn cover, such as the id of the record. The same seed gives the same cover
     * everywhere and in every session. Thus the records without pictures in a grid do not all look the same.
     */
    seed?: string
    /** Draws the cover for a wide frame, such as that of a video, and not for a square. */
    wide?: boolean
    className?: string
}

/**
 * The cover of a record: its picture, or a drawn cover in the hues of the theme. A drawn cover is a gradient
 * between two hues with one motif on top. It comes from a stable `seed`, unless `cover` sets it.
 *
 * A picture replaces the drawn cover only after it has loaded. Thus nothing moves while it loads, and a
 * broken picture never shows. The artwork fills the box that contains it.
 */
export function Artwork({ src, alt, cover, seed = '', wide = false, className }: ArtworkProps) {
    const id = useId()
    const [loaded, setLoaded] = useState<string | null>(null)
    const drawn = cover ?? coverFor(seed)
    const width = wide ? 160 : 100
    const shown = src !== undefined && loaded === src
    const picture = useRef<HTMLImageElement>(null)
    // A picture that loaded before the page was hydrated fired its load with no one listening.
    useEffect(() => {
        const element = picture.current
        if (src !== undefined && element !== null && element.complete && element.naturalWidth > 0) setLoaded(src)
    }, [src])
    return (
        <span
            data-slot="artwork"
            aria-hidden={alt === undefined || undefined}
            className={cn('relative block size-full overflow-hidden', className)}
        >
            {!shown && (
                <svg
                    viewBox={`0 0 ${String(width)} 100`}
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden
                    data-motif={drawn.motif}
                    className="absolute inset-0 block size-full"
                >
                    <defs>
                        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stopColor={ARTWORK_HUES[drawn.from]} />
                            <stop offset="1" stopColor={ARTWORK_HUES[drawn.to]} />
                        </linearGradient>
                    </defs>
                    <rect width={width} height="100" fill={`url(#${id})`} />
                    <Motif motif={drawn.motif} width={width} />
                </svg>
            )}
            {src !== undefined && (
                <img
                    ref={picture}
                    src={src}
                    alt={alt ?? ''}
                    loading="lazy"
                    decoding="async"
                    onLoad={() => setLoaded(src)}
                    onError={() => setLoaded(null)}
                    className={cn('absolute inset-0 block size-full object-cover', !shown && 'invisible')}
                />
            )}
        </span>
    )
}

/** The motif's shapes, in the light and dark inks over the gradient. */
function Motif({ motif, width }: { motif: ArtworkMotif; width: number }) {
    return coverShapes(motif, width).map(({ d, ink, opacity, stroke }, index) =>
        stroke === undefined ? (
            <path key={index} d={d} fill={COVER_INKS[ink]} opacity={opacity} />
        ) : (
            <path key={index} d={d} fill="none" stroke={COVER_INKS[ink]} strokeWidth={stroke} strokeLinecap="round" opacity={opacity} />
        ),
    )
}
