'use client'

import { createContext, useContext, type ReactNode } from 'react'

/** The position in a slide: the current step, counted from 0, and the number of steps. Outside a deck, `step` is undefined. */
export interface SlideStep {
    step: number | undefined
    steps: number
}

const SlideStepContext = createContext<SlideStep>({ step: undefined, steps: 1 })

export interface SlideStepProviderProps {
    value: SlideStep
    children: ReactNode
}

/** Gives the current step to the content of a slide. `Deck` puts one around every slide. */
export function SlideStepProvider({ value, children }: SlideStepProviderProps) {
    return <SlideStepContext value={value}>{children}</SlideStepContext>
}

/**
 * The current step of the slide that contains the component, and its number of steps. With it, the content of
 * a slide can show one step at a time. Outside a deck, `step` is undefined, and all content shows.
 */
export function useSlideStep(): SlideStep {
    return useContext(SlideStepContext)
}
