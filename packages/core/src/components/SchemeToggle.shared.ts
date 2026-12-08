import type { WordsPart } from '../lib/words'
import type { SchemeToggleWords } from './SchemeToggle'

export const SCHEME_TOGGLE_WORDS: SchemeToggleWords = {
    toLight: 'Switch to light',
    toDark: 'Switch to dark',
}

/** Where a catalog holds a scheme toggle's words. */
export const SCHEME_TOGGLE_PART: WordsPart<SchemeToggleWords> = { id: 'schemeToggle', words: SCHEME_TOGGLE_WORDS }
