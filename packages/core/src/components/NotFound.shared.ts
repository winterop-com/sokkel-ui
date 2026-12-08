import type { WordsPart, WordMessages } from '../lib/words'
import type { NotFoundWords } from './NotFound'

export const NOT_FOUND_WORDS: NotFoundWords = {
    title: 'Nothing at this address',
    detail: (address) => `There is no page at ${address}.`,
    home: 'Go home',
}

/** Where a catalog holds a not-found page's words, and the arguments its phrases name. */
export const NOT_FOUND_PART: WordsPart<NotFoundWords> = { id: 'notFound', words: NOT_FOUND_WORDS, args: { detail: 'address' } }

/** A not-found page's phrases as ICU messages in English, for the catalog. */
export const NOT_FOUND_MESSAGES: WordMessages<NotFoundWords> = { detail: 'There is no page at {address}.' }
