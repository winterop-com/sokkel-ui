import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FRAME, SLIDE_SUBTITLE, SLIDE_TITLE } from './slide-look'

export interface TitleSlideProps {
    /** The small line above the headline, in the accent color, such as "Harbor · 2026". */
    kicker?: ReactNode
    /** The title of the deck or the section. It is the largest line of any slide. */
    headline: ReactNode
    /** A muted line below the headline: the subject of the talk, or the speaker. */
    subtitle?: ReactNode
    className?: string
}

/**
 * The first slide of a talk or a section. It has a kicker in the accent color, a headline and a muted
 * subtitle below it. The headline is one and a half times as large as that of any other slide. The text
 * aligns with the start edge, and is in the vertical center of the stage.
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
