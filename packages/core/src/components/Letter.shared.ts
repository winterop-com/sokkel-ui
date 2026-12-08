import type { WordsPart, WordMessages } from '../lib/words'
import type { LetterWords } from './Letter'

export const LETTER_WORDS: LetterWords = { attached: 'Has attachments', to: (names) => `to ${names}` }

/** Where a catalog holds a letter's words. */
export const LETTER_PART: WordsPart<LetterWords> = { id: 'letter', words: LETTER_WORDS, args: { to: 'names' } }

/** A letter's phrases as ICU messages in English, for the catalog. */
export const LETTER_MESSAGES: WordMessages<LetterWords> = { to: 'to {names}' }
