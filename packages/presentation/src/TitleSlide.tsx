import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FRAME, SLIDE_SUBTITLE, SLIDE_TITLE } from './slide-look'

export interface TitleSlideProps {
    /** The small line over the headline, in the accent, such as "Harbor · 2026". */
    kicker?: ReactNode
    /** The deck's or the section's title, the largest line a slide draws. */
    headline: ReactNode
    /** A line under it, muted: what the talk is about, or who gives it. */
    subtitle?: ReactNode
    className?: string
}

/**
 * The slide a talk or a section opens with: a kicker in the accent, a headline half again as large as
 * any other slide's, and a muted subtitle under it, set from the start edge and centered down the
 * stage.
 */
export function TitleSlide({ kicker, headline, subtitle, className }: TitleSlideProps) {
    return (
        <div data-slot="title-slide" className={cn(SLIDE_FRAME, 'justify-center gap-4', className)}>
            {kicker !== undefined && kicker !== null && <Kicker>{kicker}</Kicker>}
            <h2 className={SLIDE_TITLE}>{headline}</h2>
            {subtitle !== undefined && subtitle !== null && <p className={cn(SLIDE_SUBTITLE, 'max-w-4/5')}>{subtitle}</p>}
        </div>
    )
}
