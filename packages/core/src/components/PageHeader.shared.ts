import type { WordsPart } from '../lib/words'
import type { PageHeaderWords } from './PageHeader'

/** A page header's own words in English. A header that has its own words starts from these. */
export const PAGE_HEADER_WORDS: PageHeaderWords = { back: 'Back', trail: 'Where you are', more: 'More', moreWays: 'More ways' }

/** Where a catalog holds a page header's words. */
export const PAGE_HEADER_PART: WordsPart<PageHeaderWords> = { id: 'pageHeader', words: PAGE_HEADER_WORDS }
