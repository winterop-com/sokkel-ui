import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FRAME, SLIDE_HEADLINE } from './slide-look'

export interface SlideProps {
    /** The small line over the headline, in the accent. */
    kicker?: ReactNode
    /** The slide's headline, at its top. */
    headline?: ReactNode
    /** What the slide shows under its headline, filling the room left: a chart, a table, a picture. */
    children?: ReactNode
    className?: string
}

/**
 * A free slide: its kicker and headline at the top, as every layout draws them, and whatever the app
 * puts in it filling the rest of the stage, such as a `Chart` from the charts package, which fills
 * the room it is given. It reads the step it stands at, as any content can, with `useSlideStep`.
 */
export function Slide({ kicker, headline, children, className }: SlideProps) {
    const headed = (kicker !== undefined && kicker !== null) || (headline !== undefined && headline !== null)
    return (
        <div data-slot="slide" className={cn(SLIDE_FRAME, 'gap-8', className)}>
            {headed && (
                <header className="flex flex-col gap-2">
                    {kicker !== undefined && kicker !== null && <Kicker>{kicker}</Kicker>}
                    {headline !== undefined && headline !== null && <h2 className={SLIDE_HEADLINE}>{headline}</h2>}
                </header>
            )}
            {children !== undefined && children !== null && (
                <div data-slot="slide-body" className="relative flex min-h-0 flex-1 flex-col">
                    {children}
                </div>
            )}
        </div>
    )
}
