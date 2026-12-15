/** How a steps slide draws the steps after the current one: dimmed in their places, or hidden there until reached. */
export type StepsSlideLater = 'dimmed' | 'hidden'

/** The ways a steps slide draws its later steps, in order. */
export const STEPS_SLIDE_LATER: readonly StepsSlideLater[] = ['dimmed', 'hidden']

/** Where a step stands against the current one: done, current, or still to come; every one is `done` with none current. */
export type StepState = 'done' | 'current' | 'later'

/** Each of `count` steps' state with step `current` (counted from 0) the current one, or every one done when it is undefined. */
export function stepStates(count: number, current: number | undefined): StepState[] {
    return Array.from({ length: Math.max(0, count) }, (_, index) =>
        current === undefined ? 'done' : index < current ? 'done' : index === current ? 'current' : 'later',
    )
}

/** More steps than this and the steps slide draws them a size down, so they still fit the stage. */
export const ROOMY_STEPS = 4
