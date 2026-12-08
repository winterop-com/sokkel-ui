import type { WordsPart } from '../lib/words'
import type { StarButtonWords } from './StarButton'

export const STAR_BUTTON_WORDS: StarButtonWords = { star: 'Add to favorites', unstar: 'Remove from favorites' }

/** Where a catalog holds a star button's words. */
export const STAR_BUTTON_PART: WordsPart<StarButtonWords> = { id: 'starButton', words: STAR_BUTTON_WORDS }
