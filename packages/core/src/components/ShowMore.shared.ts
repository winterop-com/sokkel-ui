import type { WordsPart } from '../lib/words'
import type { ShowMoreWords } from './ShowMore'

export const SHOW_MORE_WORDS: ShowMoreWords = { more: 'Show more', less: 'Show less' }

/** Where a catalog holds a show-more button's words. */
export const SHOW_MORE_PART: WordsPart<ShowMoreWords> = { id: 'showMore', words: SHOW_MORE_WORDS }
