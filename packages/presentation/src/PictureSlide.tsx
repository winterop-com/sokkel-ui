'use client'

import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { LowerThird } from './LowerThird'
import type { VideoOverlaySize, VideoOverlayTone } from './LowerThird.shared'
import type { PictureSlideFit } from './PictureSlide.shared'
import { useSlideStep } from './slide-step'

export { PICTURE_SLIDE_FITS } from './PictureSlide.shared'
export type { PictureSlideFit } from './PictureSlide.shared'
export type { VideoOverlaySize, VideoOverlayTone } from './LowerThird.shared'

export interface PictureSlideProps {
    /** The picture's address. */
    src?: string
    /** What the picture shows, for a screen reader; empty for a picture that only sets a scene. */
    alt?: string
    /** What fills the stage in place of `src`: a video, a drawing, a map. */
    picture?: ReactNode
    /** How the picture fits the stage: `cover` fills it, cut at the edges, by default; `contain` shows it whole. */
    fit?: PictureSlideFit
    /** The lower third's large line: who or what is on screen. Without it, no lower third is drawn. */
    headline?: ReactNode
    /** The lower third's small line over it, in the accent. */
    kicker?: ReactNode
    /** The lower third's accent. */
    tone?: VideoOverlayTone
    /** The lower third's size. */
    size?: VideoOverlaySize
    /**
     * Whether the lower third shows, in place of the step of the deck slide it is drawn in. In a deck
     * slide of two steps it slides in at the second, over the picture alone at the first; in one of
     * one step, and outside a deck, it shows at once.
     */
    open?: boolean
    className?: string
}

/**
 * A picture filling the stage, with a lower third naming who or what is on it at its lower left: an
 * accent bar, a kicker in capitals and a large headline on the dark translucent ground, the
 * `LowerThird` a video wears. It keeps above two lines of captions while a narration's captions
 * show, as it does over a video. In a deck slide of two steps the lower third slides in at the second.
 */
export function PictureSlide({ src, alt = '', picture, fit = 'cover', headline, kicker, tone, size, open, className }: PictureSlideProps) {
    const { step, steps } = useSlideStep()
    const shown = open ?? (step === undefined || steps < 2 || step >= 1)
    return (
        <div data-slot="picture-slide" className={cn('absolute inset-0 overflow-hidden bg-terminal', className)}>
            {picture ??
                (src !== undefined && (
                    <img
                        src={src}
                        alt={alt}
                        className={cn('absolute inset-0 size-full', fit === 'cover' ? 'object-cover' : 'object-contain')}
                    />
                ))}
            {headline !== undefined && headline !== null && (
                <LowerThird headline={headline} kicker={kicker} tone={tone} size={size} open={shown} />
            )}
        </div>
    )
}
