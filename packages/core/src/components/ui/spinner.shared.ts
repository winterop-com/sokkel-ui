import type { WordsPart } from '../../lib/words'
import type { SpinnerWords } from './spinner'

export const SPINNER_WORDS: SpinnerWords = { label: 'Loading' }

/** Where a catalog holds a spinner's words. */
export const SPINNER_PART: WordsPart<SpinnerWords> = { id: 'spinner', words: SPINNER_WORDS }
