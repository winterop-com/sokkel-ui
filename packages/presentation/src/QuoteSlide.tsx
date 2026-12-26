import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FRAME } from './slide-look'

export interface QuoteSlideProps {
    /** The words of the quotation, without quotation marks. The slide draws its own marks. */
    quote: ReactNode
    /** The name of the speaker. */
    name?: ReactNode
    /** The role of the speaker, or the place of the quotation. It is muted, after the name. */
    role?: ReactNode
    /** The small line above the quotation, in the accent color. */
    kicker?: ReactNode
    className?: string
}

/**
 * A quotation on its own slide. A large opening mark in the accent color comes before the words. The words
 * are as large as a headline, and use most of the width of the stage. The speaker is below them, with a
 * strong name and a muted role.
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
