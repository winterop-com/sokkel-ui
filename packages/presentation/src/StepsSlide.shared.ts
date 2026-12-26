/**
 * How a steps slide draws the steps after the current one. `dimmed` shows them dimmed in their places.
 * `hidden` hides them until the slide gets to them.
 */
export type StepsSlideLater = 'dimmed' | 'hidden'

/** The ways in which a steps slide draws its later steps, in order. */
export const STEPS_SLIDE_LATER: readonly StepsSlideLater[] = ['dimmed', 'hidden']

/** The state of a step relative to the current one: done, current or later. Without a current step, every step is `done`. */
export type StepState = 'done' | 'current' | 'later'

/**
 * The state of each of `count` steps. `current` is the current step, counted from 0. When it is undefined,
 * every step is done.
 */
export function stepStates(count: number, current: number | undefined): StepState[] {
    return Array.from({ length: Math.max(0, count) }, (_, index) =>
        current === undefined ? 'done' : index < current ? 'done' : index === current ? 'current' : 'later',
    )
}

/** The number of steps above which the steps slide uses a smaller size, so that they still fit the stage. */
export const ROOMY_STEPS = 4
