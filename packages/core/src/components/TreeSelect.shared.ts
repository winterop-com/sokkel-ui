import type { WordsPart, WordMessages } from '../lib/words'
import type { TreeSelectWords } from './TreeSelect'

export const TREE_SELECT_WORDS: TreeSelectWords = {
    placeholder: 'Choose',
    search: 'Search',
    clear: 'Clear',
    empty: 'Nothing matches.',
    emptyBranch: 'Empty',
    selected: (count) => `${count.toLocaleString('en-US')} chosen`,
    loading: 'Loading',
    failed: 'This level did not load.',
    retry: 'Try again',
    searching: 'Searching',
    searchFailed: 'The search did not answer.',
}

/** Where a catalog holds a tree select's words, and the arguments its phrases name. */
export const TREE_SELECT_PART: WordsPart<TreeSelectWords> = { id: 'treeSelect', words: TREE_SELECT_WORDS, args: { selected: 'count' } }

/** A tree select's phrases as ICU messages in English, for the catalog. */
export const TREE_SELECT_MESSAGES: WordMessages<TreeSelectWords> = { selected: '{count, number} chosen' }
