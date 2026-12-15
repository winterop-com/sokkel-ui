import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FIGURE, SLIDE_FRAME, SLIDE_HEADLINE, SLIDE_SUBTITLE } from './slide-look'

export interface StatementSlideProps {
    /** The one thing the slide says, such as "Every night, on time, for a year". */
    statement: ReactNode
    /** A big number over it, in the accent, such as "99.8%": the statement then says what it counts. */
    figure?: ReactNode
    /** The small line over it all, in the accent. */
    kicker?: ReactNode
    /** A muted line under the statement: where the number comes from, or what follows from it. */
    detail?: ReactNode
    className?: string
}

/**
 * One statement in the middle of the stage, as large as a headline; or a big number in the accent,
 * two and a half times the display size, with the statement under it saying what it counts. A
 * kicker over them and a muted detail under them are optional.
 */
export function StatementSlide({ statement, figure, kicker, detail, className }: StatementSlideProps) {
    const counted = figure !== undefined && figure !== null
    return (
        <div data-slot="statement-slide" className={cn(SLIDE_FRAME, 'items-center justify-center gap-4 text-center', className)}>
            {kicker !== undefined && kicker !== null && <Kicker>{kicker}</Kicker>}
            {counted && (
                <p data-slot="statement-figure" className={SLIDE_FIGURE}>
                    {figure}
                </p>
            )}
            <p
                data-slot="statement"
                className={cn('max-w-4/5', counted ? 'text-stat font-semibold text-balance text-terminal-foreground' : SLIDE_HEADLINE)}
            >
                {statement}
            </p>
            {detail !== undefined && detail !== null && <p className={cn(SLIDE_SUBTITLE, 'max-w-3/4')}>{detail}</p>}
        </div>
    )
}
