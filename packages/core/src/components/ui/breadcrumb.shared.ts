import type { WordsPart } from '../../lib/words'
import type { BreadcrumbWords } from './breadcrumb'

export const BREADCRUMB_WORDS: BreadcrumbWords = { label: 'Breadcrumb', more: 'More' }

/** Where a catalog holds a breadcrumb's words. */
export const BREADCRUMB_PART: WordsPart<BreadcrumbWords> = { id: 'breadcrumb', words: BREADCRUMB_WORDS }
