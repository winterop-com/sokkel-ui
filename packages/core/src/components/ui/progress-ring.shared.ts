import type { WordsPart } from '../../lib/words'
import type { ProgressRingWords } from './progress-ring'

export const PROGRESS_RING_WORDS: ProgressRingWords = { label: 'Progress' }

/** Where a catalog holds the words a progress ring says. */
export const PROGRESS_RING_PART: WordsPart<ProgressRingWords> = { id: 'progressRing', words: PROGRESS_RING_WORDS }
