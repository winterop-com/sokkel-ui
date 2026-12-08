import type { WordsPart } from '../lib/words'
import type { LoadingWords } from './Loading'

export const LOADING_WORDS: LoadingWords = { label: 'Loading', page: 'Loading the page' }

/** Where a catalog holds the loading parts' words. */
export const LOADING_PART: WordsPart<LoadingWords> = { id: 'loading', words: LOADING_WORDS }
