import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FRAME, SLIDE_HEADLINE } from './slide-look'

export interface SlideProps {
    /** The small line above the headline, in the accent color. */
    kicker?: ReactNode
    /** The headline of the slide, at its top. */
    headline?: ReactNode
    /** The content of the slide below its headline, which fills the available space: a chart, a table, a picture. */
    children?: ReactNode
    className?: string
}

/**
 * A free slide, with a kicker, a headline and the app's own content. The kicker and the headline are at the
 * top, with the same look as in every layout.
 *
 * The content fills the remaining stage. An example is a `Chart` from the charts package, which fills its
 * given space. Any content can read the current step of the slide with `useSlideStep`.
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
