import type { WordsPart, WordMessages } from '../lib/words'
import type { SearchResultsWords } from './SearchResults'

export const SEARCH_RESULTS_WORDS: SearchResultsWords = {
    placeholder: 'Search',
    count: (total) => (total === 1 ? '1 result' : `${total.toLocaleString('en-US')} results`),
    facets: 'Filters',
    more: 'More',
    loading: 'Searching',
    empty: (query) => `Nothing matches “${query}”.`,
    failed: 'The search did not answer.',
    clear: 'Clear the search',
}

/** Where a catalog holds search results's words, and the arguments its phrases name. */
export const SEARCH_RESULTS_PART: WordsPart<SearchResultsWords> = {
    id: 'searchResults',
    words: SEARCH_RESULTS_WORDS,
    args: { count: 'total', empty: 'query' },
}

/** Search results's phrases as ICU messages in English, for the catalog. */
export const SEARCH_RESULTS_MESSAGES: WordMessages<SearchResultsWords> = {
    count: '{total, plural, one {# result} other {# results}}',
    empty: 'Nothing matches “{query}”.',
}
