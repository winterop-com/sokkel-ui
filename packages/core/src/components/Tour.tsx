'use client'

import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { openOverlay } from '../lib/overlay'
import { useWords } from '../lib/words'
import { Button } from './ui/button'
import { Popover, PopoverContent, PopoverDescription, PopoverTitle } from './ui/popover'
import { SPOTLIGHT_PAD, TOUR_PART, spotlightHole } from './Tour.shared'

export { SPOTLIGHT_PAD, TOUR_MESSAGES, TOUR_PART, TOUR_WORDS, spotlightHole } from './Tour.shared'

/** One step of a tour: the part of the page that it shows, and the text about it. */
export interface TourStep {
    /** The selector of the target element, which the tour finds when the step opens. Without it, the step is in the middle of the page. */
    target?: string
    title: string
    body: ReactNode
    /** The side of the target on which the card of the step opens. */
    side?: 'top' | 'bottom' | 'left' | 'right'
    /**
     * Lets the user press the target through the spotlight, for a step that asks a person to try
     * it. The user can never press the page around it.
     */
    interactive?: boolean
}

export interface TourWords {
    /** The place in the tour, from the step and the number of steps. */
    progress: (step: number, steps: number) => string
    back: string
    next: string
    done: string
    skip: string
}

export interface TourProps {
    steps: readonly TourStep[]
    /** Whether the tour shows. */
    open: boolean
    /** Called with false when the tour ends: it is done, the user skips it, or the user presses Escape. */
    onOpenChange: (open: boolean) => void
    /** The shown step, from 0, when the app controls it with `onStepChange`. */
    step?: number
    onStepChange?: (step: number) => void
    words?: Partial<TourWords>
}

/** The middle of the window, a point a step without a target stands on. */
const MIDDLE = {
    getBoundingClientRect: () => DOMRect.fromRect({ x: window.innerWidth / 2, y: window.innerHeight / 2, width: 0, height: 0 }),
}

/** Moves a card under the middle up by half its height, so it stands centered on it. */
const centered = ({ positioner }: { positioner: { height: number } }) => -positioner.height / 2

/** The target's box on the page, followed as the page scrolls or resizes. */
function useTargetBox(selector: string | undefined, open: boolean): { element: Element | null; box: DOMRect | null } {
    const [found, setFound] = useState<{ element: Element | null; box: DOMRect | null }>({ element: null, box: null })
    useEffect(() => {
        if (!open || selector === undefined) {
            setFound({ element: null, box: null })
            return
        }
        const element = document.querySelector(selector)
        const measure = () => setFound({ element, box: element?.getBoundingClientRect() ?? null })
        element?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        measure()
        window.addEventListener('resize', measure)
        window.addEventListener('scroll', measure, true)
        return () => {
            window.removeEventListener('resize', measure)
            window.removeEventListener('scroll', measure, true)
        }
    }, [selector, open])
    return found
}

/**
 * A guided tour of a page, one step at a time. Each step is a card beside the part of the page that
 * it is about. The page is dim, except for that part, which has a ring.
 *
 * The user cannot use the page during a tour. A backdrop under the dim layer takes every press
 * outside the card, also on the target unless its step is `interactive`. The focus stays in the
 * card until the tour ends, and then returns to its earlier place.
 *
 * The card shows the place in the tour, its title and its text, and moves back and forward. The
 * button of the last step ends the tour, and so do Skip tour and Escape. A step without a target,
 * or with a target that is not on the page, is in the middle. The app stores whether the user saw
 * the tour.
 */
export function Tour({ steps, open, onOpenChange, step, onStepChange, words: given }: TourProps) {
    const words = useWords(TOUR_PART, given)
    const [own, setOwn] = useState(0)
    const at = Math.min(Math.max(0, step ?? own), Math.max(0, steps.length - 1))
    const current = steps.at(at)
    const { element, box } = useTargetBox(current?.target, open)
    const last = at === steps.length - 1

    // A tour holds the page: the keys bound behind it stay quiet, and focus goes back where it was when it ends.
    useLayoutEffect(() => {
        if (!open) return undefined
        const layer = openOverlay()
        const opener =
            document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
        return () => {
            layer.close()
            if (opener?.isConnected === true) opener.focus({ preventScroll: true })
        }
    }, [open])

    const go = (next: number) => {
        if (step === undefined) setOwn(next)
        onStepChange?.(next)
    }
    const end = () => {
        onOpenChange(false)
        if (step === undefined) setOwn(0)
    }

    if (!open || current === undefined) return null
    return (
        <>
            <div
                aria-hidden
                data-slot="tour-backdrop"
                className="pointer-events-auto fixed inset-0 z-dialog"
                style={current.interactive === true && box !== null ? { clipPath: spotlightHole(box) } : undefined}
            />
            <div
                aria-hidden
                data-slot="tour-spotlight"
                className={cn(
                    'pointer-events-none fixed z-dialog transition-all duration-base motion-reduce:transition-none',
                    box !== null && 'rounded-control outline-2 outline-primary',
                )}
                style={
                    box === null
                        ? { inset: 0, backgroundColor: 'var(--scrim)' }
                        : {
                              left: box.left - SPOTLIGHT_PAD,
                              top: box.top - SPOTLIGHT_PAD,
                              width: box.width + SPOTLIGHT_PAD * 2,
                              height: box.height + SPOTLIGHT_PAD * 2,
                              boxShadow: '0 0 0 9999px var(--scrim)',
                          }
                }
            />
            <Popover
                open
                modal="trap-focus"
                onOpenChange={(next, details) => {
                    // A press outside the card lands on the backdrop or the target; only Escape and the buttons end the tour.
                    if (!next && details.reason !== 'outside-press' && details.reason !== 'focus-out') end()
                }}
            >
                <PopoverContent
                    anchor={element ?? MIDDLE}
                    side={element === null ? 'bottom' : (current.side ?? 'bottom')}
                    sideOffset={element === null ? centered : 12}
                    data-slot="tour-step"
                    className="w-80"
                >
                    <div className="flex flex-col gap-3">
                        <div className="flex items-baseline justify-between gap-2">
                            <PopoverTitle>{current.title}</PopoverTitle>
                            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                {words.progress(at + 1, steps.length)}
                            </span>
                        </div>
                        <PopoverDescription render={<div />}>{current.body}</PopoverDescription>
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={end}>
                                {words.skip}
                            </Button>
                            <span className="flex-1" />
                            {at > 0 && (
                                <Button variant="outline" size="sm" onClick={() => go(at - 1)}>
                                    {words.back}
                                </Button>
                            )}
                            <Button size="sm" autoFocus onClick={last ? end : () => go(at + 1)}>
                                {last ? words.done : words.next}
                            </Button>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>
        </>
    )
}
