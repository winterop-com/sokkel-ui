import type { WordsPart } from '../lib/words'
import type { SubNavWords } from './SubNav'

export const SUB_NAV_WORDS: SubNavWords = {
    resize: 'Resize the column',
    show: 'Show the column',
    folded: 'Column hidden',
    unfolded: 'Column shown',
}

/** Where a catalog holds a sub-navigation's words. */
export const SUB_NAV_PART: WordsPart<SubNavWords> = { id: 'subNav', words: SUB_NAV_WORDS }
