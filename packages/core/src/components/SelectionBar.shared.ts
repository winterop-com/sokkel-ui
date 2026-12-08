import type { WordsPart, WordMessages } from '../lib/words'
import type { SelectionBarWords } from './SelectionBar'

export const SELECTION_BAR_WORDS: SelectionBarWords = {
    selected: (count) => `${count.toLocaleString('en-US')} selected`,
    clear: 'Clear',
    label: 'Selection',
}

/** Where a catalog holds a selection bar's words, and the arguments its phrases name. */
export const SELECTION_BAR_PART: WordsPart<SelectionBarWords> = {
    id: 'selectionBar',
    words: SELECTION_BAR_WORDS,
    args: { selected: 'count' },
}

/** A selection bar's phrases as ICU messages in English, for the catalog. */
export const SELECTION_BAR_MESSAGES: WordMessages<SelectionBarWords> = { selected: '{count, number} selected' }
