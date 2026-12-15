import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FRAME } from './slide-look'

export interface QuoteSlideProps {
    /** What was said, without quotation marks: the slide draws its own. */
    quote: ReactNode
    /** Who said it. */
    name?: ReactNode
    /** What they are, or where they said it, muted after the name. */
    role?: ReactNode
    /** The small line over it, in the accent. */
    kicker?: ReactNode
    className?: string
}

/**
 * A quotation on its own slide: a large opening mark in the accent, the words as large as a headline
 * over most of the stage's width, and who said it under them, the name strong and the role muted.
 */
export function QuoteSlide({ quote, name, role, kicker, className }: QuoteSlideProps) {
    const named = name !== undefined && name !== null
    const roled = role !== undefined && role !== null
    return (
        <figure data-slot="quote-slide" className={cn(SLIDE_FRAME, 'justify-center gap-5', className)}>
            {kicker !== undefined && kicker !== null && <Kicker>{kicker}</Kicker>}
            <span
                aria-hidden
                className="-mb-4 h-[calc(var(--text-display)*1.25)] text-[length:calc(var(--text-display)*2.5)] leading-none font-bold text-terminal-accent"
            >
                “
            </span>
            <blockquote className="max-w-5/6 text-display font-semibold text-balance text-terminal-foreground">{quote}</blockquote>
            {(named || roled) && (
                <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    {named && <span className="text-page font-bold text-terminal-foreground">{name}</span>}
                    {roled && <span className="text-base text-terminal-muted">{role}</span>}
                </figcaption>
            )}
        </figure>
    )
}
