'use client'

import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { COMPARISON_SLIDE_PART } from './ComparisonSlide.shared'
import { Kicker } from './Kicker'
import { SLIDE_FRAME, SLIDE_HEADLINE, SLIDE_KICKER, SLIDE_RAISED, SLIDE_REVEAL } from './slide-look'
import { useSlideStep } from './slide-step'

export { COMPARISON_SLIDE_PART, COMPARISON_SLIDE_WORDS } from './ComparisonSlide.shared'

/** The words a comparison slide says, each with an English default. */
export interface ComparisonSlideWords {
    /** The label over the side before the change. */
    before: string
    /** The label over the side after it. */
    after: string
}

export interface ComparisonSlideProps {
    /** How it was, such as "A cron line on one host". */
    before: ReactNode
    /** How it is now, such as "A scheduled job, retried twice". */
    after: ReactNode
    /** The slide's headline, over the two sides. */
    headline?: ReactNode
    /** The small line over the headline, in the accent. */
    kicker?: ReactNode
    /**
     * Whether the side after shows, in place of the step of the deck slide it is drawn in. In a deck
     * slide of two steps it shows from the second; in one of one step, and outside a deck, at once.
     */
    revealed?: boolean
    words?: Partial<ComparisonSlideWords>
    className?: string
}

/**
 * A change as two sides, before → after: each on a raised panel under its label, the side before
 * in the stage's ink with its label muted, the side after edged and labeled in the accent, an
 * arrow in the accent between them. In a deck slide of two steps the side after comes in at the
 * second, so a talk can show how it was before saying what changed.
 */
export function ComparisonSlide({ before, after, headline, kicker, revealed, words: given, className }: ComparisonSlideProps) {
    const words = useWords(COMPARISON_SLIDE_PART, given)
    const { step, steps } = useSlideStep()
    const shown = revealed ?? (step === undefined || steps < 2 || step >= 1)
    return (
        <div data-slot="comparison-slide" className={cn(SLIDE_FRAME, 'gap-8', className)}>
            {(kicker !== undefined || headline !== undefined) && (
                <header className="flex flex-col gap-2">
                    {kicker !== undefined && kicker !== null && <Kicker>{kicker}</Kicker>}
                    {headline !== undefined && headline !== null && <h2 className={SLIDE_HEADLINE}>{headline}</h2>}
                </header>
            )}
            <div className="my-auto grid min-h-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-6">
                <section data-slot="comparison-before" className={cn('flex flex-col gap-4 rounded-surface p-8', SLIDE_RAISED)}>
                    <h3 className={cn(SLIDE_KICKER, 'text-terminal-muted')}>{words.before}</h3>
                    <div className="text-stat font-semibold text-balance text-terminal-foreground">{before}</div>
                </section>
                <ArrowRight
                    aria-hidden
                    className={cn('size-12 self-center text-terminal-accent rtl:rotate-180', SLIDE_REVEAL, !shown && 'opacity-0')}
                />
                <section
                    data-slot="comparison-after"
                    aria-hidden={shown ? undefined : true}
                    className={cn(
                        'flex flex-col gap-4 rounded-surface border-s-4 border-terminal-accent p-8',
                        SLIDE_RAISED,
                        SLIDE_REVEAL,
                        !shown && 'invisible opacity-0',
                    )}
                >
                    <h3 className={cn(SLIDE_KICKER, 'text-terminal-accent')}>{words.after}</h3>
                    <div className="text-stat font-semibold text-balance text-terminal-foreground">{after}</div>
                </section>
            </div>
        </div>
    )
}
