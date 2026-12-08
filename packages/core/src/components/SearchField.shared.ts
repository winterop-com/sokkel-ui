import type { WordsPart } from '../lib/words'
import type { SearchFieldWords } from './SearchField'

export const SEARCH_FIELD_WORDS: SearchFieldWords = {
    placeholder: 'Search',
    clear: 'Clear the search',
}

/** Where a catalog holds a search field's words. */
export const SEARCH_FIELD_PART: WordsPart<SearchFieldWords> = { id: 'searchField', words: SEARCH_FIELD_WORDS }
