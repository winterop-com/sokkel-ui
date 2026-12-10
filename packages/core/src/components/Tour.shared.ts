import type { WordsPart, WordMessages } from '../lib/words'
import type { TourWords } from './Tour'

export const TOUR_WORDS: TourWords = {
    progress: (step, steps) => `${step.toLocaleString('en-US')} of ${steps.toLocaleString('en-US')}`,
    back: 'Back',
    next: 'Next',
    done: 'Done',
    skip: 'Skip tour',
}

/** Where a catalog holds a tour's words, and the arguments its phrases name. */
export const TOUR_PART: WordsPart<TourWords> = { id: 'tour', words: TOUR_WORDS, args: { progress: 'step steps' } }

/** A tour's phrases as ICU messages in English, for the catalog. */
export const TOUR_MESSAGES: WordMessages<TourWords> = {
    progress: '{step, number} of {steps, number}',
}

/** How far the spotlight's ring stands out from its target, in pixels. */
export const SPOTLIGHT_PAD = 4

/**
 * A clip path for the tour's backdrop with a hole where the spotlight stands, so presses there reach
 * the target and presses anywhere else land on the backdrop.
 */
export function spotlightHole(box: { left: number; top: number; width: number; height: number }): string {
    const left = box.left - SPOTLIGHT_PAD
    const top = box.top - SPOTLIGHT_PAD
    const right = box.left + box.width + SPOTLIGHT_PAD
    const bottom = box.top + box.height + SPOTLIGHT_PAD
    const px = (value: number) => `${String(Math.round(value * 100) / 100)}px`
    return `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${px(left)} ${px(top)}, ${px(left)} ${px(bottom)}, ${px(right)} ${px(bottom)}, ${px(right)} ${px(top)}, ${px(left)} ${px(top)})`
}
