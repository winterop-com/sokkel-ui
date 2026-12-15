import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { VIDEO_OVERLAY_TONE_CLASSES, type VideoOverlayTone } from './LowerThird.shared'
import { SLIDE_KICKER } from './slide-look'

export type { VideoOverlayTone } from './LowerThird.shared'

export interface KickerProps {
    /** The few words over a headline that say what it is part of, such as "The move · 2026". */
    children: ReactNode
    /** Its ink: the theme's accent by default, as a lower third's kicker. */
    tone?: VideoOverlayTone
    className?: string
}

/**
 * The small line over a slide's headline, as a broadcast sets it: letter-spaced, in capitals, at
 * semibold, in the accent's ink on the stage's dark ground. Every slide layout draws its `kicker`
 * with it, and a free slide's content can too.
 */
export function Kicker({ children, tone = 'primary', className }: KickerProps) {
    return (
        <p data-slot="kicker" className={cn(SLIDE_KICKER, VIDEO_OVERLAY_TONE_CLASSES[tone].ink, className)}>
            {children}
        </p>
    )
}
