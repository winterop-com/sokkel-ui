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
