import type { WordsPart } from '../lib/words'
import type { SplitButtonWords } from './SplitButton'

export const SPLIT_BUTTON_WORDS: SplitButtonWords = { more: 'More ways' }

/** Where a catalog holds a split button's words. */
export const SPLIT_BUTTON_PART: WordsPart<SplitButtonWords> = { id: 'splitButton', words: SPLIT_BUTTON_WORDS }
