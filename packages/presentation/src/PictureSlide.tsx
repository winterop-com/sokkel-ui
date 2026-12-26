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
    /** The address of the picture. */
    src?: string
    /** The description of the picture, for a screen reader. Leave it empty for a picture that gives no information. */
    alt?: string
    /** The content that fills the stage in place of `src`: a video, a drawing, a map. */
    picture?: ReactNode
    /**
     * How the picture fits the stage. `cover` (the default) fills it and cuts the edges of the picture.
     * `contain` shows the full picture.
     */
    fit?: PictureSlideFit
    /**
     * The large line of the lower third, which names the person or the thing on the screen. Without it, there
     * is no lower third.
     */
    headline?: ReactNode
    /** The small line of the lower third above the headline, in the accent color. */
    kicker?: ReactNode
    /** The accent of the lower third. */
    tone?: VideoOverlayTone
    /** The size of the lower third. */
    size?: VideoOverlaySize
    /**
     * Whether the lower third shows. It replaces the step of the deck slide that contains it. In a deck slide
     * of two steps, the first step shows only the picture, and the lower third slides in at the second step.
     * In a slide of one step, and outside a deck, it shows immediately.
     */
    open?: boolean
    className?: string
}

/**
 * A picture that fills the stage, with a lower third that names the person or the thing in it. The lower
 * third is at the lower left, as the `LowerThird` of a video. It has a bar in the accent color, a kicker in
 * capitals and a large headline on the dark translucent background.
 *
 * While the captions of a narration show, the lower third stays above two lines of captions, as it does on a
 * video. In a deck slide of two steps, it slides in at the second step.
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
