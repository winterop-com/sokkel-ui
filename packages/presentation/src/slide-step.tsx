'use client'

import { createContext, useContext, type ReactNode } from 'react'

/** Where a slide stands: the step showing, counted from 0, of how many it has. Outside a deck, `step` is undefined. */
export interface SlideStep {
    step: number | undefined
    steps: number
}

const SlideStepContext = createContext<SlideStep>({ step: undefined, steps: 1 })

export interface SlideStepProviderProps {
    value: SlideStep
    children: ReactNode
}

/** Hands a slide's content the step it stands at; `Deck` wraps every slide it draws in one. */
export function SlideStepProvider({ value, children }: SlideStepProviderProps) {
    return <SlideStepContext value={value}>{children}</SlideStepContext>
}

/**
 * The step the slide this is drawn in stands at, and how many it has, so its content can reveal
 * itself a step at a time; `step` is undefined outside a deck, where everything shows.
 */
export function useSlideStep(): SlideStep {
    return useContext(SlideStepContext)
}
