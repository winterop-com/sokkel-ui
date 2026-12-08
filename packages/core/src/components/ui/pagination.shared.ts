import type { WordsPart } from '../../lib/words'
import type { PaginationWords } from './pagination'

export const PAGINATION_WORDS: PaginationWords = {
    label: 'Pagination',
    previous: 'Previous',
    previousLabel: 'Go to the previous page',
    next: 'Next',
    nextLabel: 'Go to the next page',
    more: 'More pages',
}

/** Where a catalog holds pagination's words. */
export const PAGINATION_PART: WordsPart<PaginationWords> = { id: 'pagination', words: PAGINATION_WORDS }
