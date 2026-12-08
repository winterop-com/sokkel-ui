import type { WordsPart, WordMessages } from '../lib/words'
import type { SaveBarWords } from './SaveBar'

export const SAVE_BAR_WORDS: SaveBarWords = {
    unsaved: (count) => (count === 1 ? '1 unsaved change' : `${count.toLocaleString('en-US')} unsaved changes`),
    discard: 'Discard',
    save: 'Save',
    saving: 'Saving',
}

/** Where a catalog holds a save bar's words, and the arguments its phrases name. */
export const SAVE_BAR_PART: WordsPart<SaveBarWords> = { id: 'saveBar', words: SAVE_BAR_WORDS, args: { unsaved: 'count' } }

/** A save bar's phrases as ICU messages in English, for the catalog. */
export const SAVE_BAR_MESSAGES: WordMessages<SaveBarWords> = {
    unsaved: '{count, plural, one {# unsaved change} other {# unsaved changes}}',
}
