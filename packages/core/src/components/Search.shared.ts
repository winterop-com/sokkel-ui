import type { WordsPart, WordMessages } from '../lib/words'
import type { SearchWords } from './Search'

export const SEARCH_WORDS: SearchWords = {
    placeholder: 'Search',
    results: 'Results',
    searching: 'Searching',
    empty: (query) => `Nothing matches “${query}”.`,
    failed: () => 'The search did not answer.',
    retry: 'Retry',
    tooShort: (minQuery) => `Type ${String(minQuery)} characters or more to search.`,
    seeAll: (query) => `See all results for “${query}”`,
    clear: 'Clear the search',
}

/** Where a catalog holds a search's words, and the arguments its phrases name. */
export const SEARCH_PART: WordsPart<SearchWords> = {
    id: 'search',
    words: SEARCH_WORDS,
    args: { empty: 'query', failed: '', tooShort: 'minQuery', seeAll: 'query' },
}

/** A search's phrases as ICU messages in English, for the catalog. */
export const SEARCH_MESSAGES: WordMessages<SearchWords> = {
    empty: 'Nothing matches “{query}”.',
    failed: 'The search did not answer.',
    tooShort: 'Type {minQuery} characters or more to search.',
    seeAll: 'See all results for “{query}”',
}
