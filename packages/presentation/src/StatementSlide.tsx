import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FIGURE, SLIDE_FRAME, SLIDE_HEADLINE, SLIDE_SUBTITLE } from './slide-look'

export interface StatementSlideProps {
    /** The statement of the slide, such as "Every night, on time, for a year". */
    statement: ReactNode
    /**
     * A large number above the statement, in the accent color, such as "99.8%". The statement then tells what
     * the number counts.
     */
    figure?: ReactNode
    /** The small line above the figure and the statement, in the accent color. */
    kicker?: ReactNode
    /** A muted line below the statement, with the source of the number or its result. */
    detail?: ReactNode
    className?: string
}

/**
 * One statement in the middle of the stage, as large as a headline. With `figure`, a large number in the
 * accent color is above it. The number has two and a half times the display size, and the statement tells
 * what it counts. The `kicker` above them and the muted `detail` below them are optional.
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
