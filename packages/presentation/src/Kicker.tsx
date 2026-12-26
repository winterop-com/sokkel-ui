import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { VIDEO_OVERLAY_TONE_CLASSES, type VideoOverlayTone } from './LowerThird.shared'
import { SLIDE_KICKER } from './slide-look'

export type { VideoOverlayTone } from './LowerThird.shared'

export interface KickerProps {
    /** A few words above a headline that name the larger subject, such as "The move · 2026". */
    children: ReactNode
    /** The ink of the kicker. The default is the theme's accent, as for the kicker of a lower third. */
    tone?: VideoOverlayTone
    className?: string
}

/**
 * The small line above the headline of a slide, as in a television broadcast. It is in spaced semibold
 * capitals, in the ink of the accent on the dark background of the stage. Every slide layout draws its
 * `kicker` with it, and the content of a free slide can also use it.
 */
export function Kicker({ children, tone = 'primary', className }: KickerProps) {
    return (
        <p data-slot="kicker" className={cn(SLIDE_KICKER, VIDEO_OVERLAY_TONE_CLASSES[tone].ink, className)}>
            {children}
        </p>
    )
}
