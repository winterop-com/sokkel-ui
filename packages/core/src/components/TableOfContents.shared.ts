import type { WordsPart } from '../lib/words'
import type { TableOfContentsWords } from './TableOfContents'

/** A table of contents' own words in English. */
export const TABLE_OF_CONTENTS_WORDS: TableOfContentsWords = {
    title: 'On this page',
    state: { complete: 'Complete', issues: 'Needs attention', open: 'Not started' },
}

/** Where a catalog holds a table of contents' words. */
export const TABLE_OF_CONTENTS_PART: WordsPart<TableOfContentsWords> = { id: 'tableOfContents', words: TABLE_OF_CONTENTS_WORDS }
