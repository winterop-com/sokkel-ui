'use client'

import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Kicker } from './Kicker'
import { SLIDE_FRAME, SLIDE_HEADLINE, SLIDE_RAISED, SLIDE_REVEAL } from './slide-look'
import { ROOMY_STEPS, stepStates, type StepsSlideLater } from './StepsSlide.shared'
import { useSlideStep } from './slide-step'

export { ROOMY_STEPS, STEPS_SLIDE_LATER, stepStates } from './StepsSlide.shared'
export type { StepsSlideLater, StepState } from './StepsSlide.shared'

export interface StepsSlideProps {
    /** The steps in order, each a short line: "Fetch", "Transform", "Validate", "Upload". */
    items: readonly ReactNode[]
    /** The headline of the slide, above the steps. */
    headline?: ReactNode
    /** The small line above the headline, in the accent color. */
    kicker?: ReactNode
    /**
     * The current step, counted from 0, in place of the step of the deck slide that contains this. Such a
     * deck slide needs as many steps as it has items. Outside a deck and without this prop, every step shows
     * and none is current.
     */
    step?: number
    /**
     * The look of the steps after the current one: `dimmed` in their places (the default), or `hidden` until
     * the slide gets to them.
     */
    later?: StepsSlideLater
    className?: string
}

/**
 * A numbered list that shows one step at a time. Each step has its number in a square tile and large text
 * beside it. The slide follows the step of the deck slide that contains it, or `step`.
 *
 * The earlier steps show in full on a raised neutral tile, and the tile of the current step has the accent
 * color. The later steps are dimmed, or hidden in their places with `later="hidden"`, so the list never
 * moves. With more than four steps, they are one size smaller, so that up to seven fit. The list is centered
 * in the space below the header. The current step has a mark for a screen reader.
 */
export function StepsSlide({ items, headline, kicker, step, later = 'dimmed', className }: StepsSlideProps) {
    const fromDeck = useSlideStep().step
    const states = stepStates(items.length, step ?? fromDeck)
    const roomy = items.length <= ROOMY_STEPS
    return (
        <div data-slot="steps-slide" className={cn(SLIDE_FRAME, 'gap-8', className)}>
            {(kicker !== undefined || headline !== undefined) && (
                <header className="flex flex-col gap-2">
                    {kicker !== undefined && kicker !== null && <Kicker>{kicker}</Kicker>}
                    {headline !== undefined && headline !== null && <h2 className={SLIDE_HEADLINE}>{headline}</h2>}
                </header>
            )}
            <ol className={cn('flex min-h-0 flex-1 flex-col justify-center', roomy ? 'gap-4' : 'gap-3')}>
                {items.map((item, index) => {
                    const state = states[index]
                    return (
                        <li
                            key={index}
                            data-step={state}
                            aria-current={state === 'current' ? 'step' : undefined}
                            aria-hidden={state === 'later' && later === 'hidden' ? true : undefined}
                            className={cn(
                                'flex items-center',
                                roomy ? 'gap-6' : 'gap-5',
                                SLIDE_REVEAL,
                                state === 'later' && (later === 'hidden' ? 'invisible opacity-0' : 'opacity-40'),
                            )}
                        >
                            <span
                                aria-hidden
                                data-slot="step-tile"
                                className={cn(
                                    'flex shrink-0 items-center justify-center rounded-surface font-bold tabular-nums',
                                    roomy ? 'size-14 text-page' : 'size-11 text-base',
                                    SLIDE_REVEAL,
                                    state === 'current' ? 'bg-terminal-accent text-terminal' : cn(SLIDE_RAISED, 'text-terminal-foreground'),
                                )}
                            >
                                {index + 1}
                            </span>
                            <span className={cn('min-w-0 font-semibold text-terminal-foreground', roomy ? 'text-stat' : 'text-page')}>
                                {item}
                            </span>
                        </li>
                    )
                })}
            </ol>
        </div>
    )
}
