import type { WordsPart, WordMessages } from '../lib/words'
import type { SavedViewsWords } from './SavedViews'

export const SAVED_VIEWS_WORDS: SavedViewsWords = {
    views: 'Views',
    none: 'Views',
    changed: 'Changed',
    save: 'Save',
    saveNew: 'Save as new view',
    rename: 'Rename',
    delete: 'Delete',
    reset: 'Reset',
    name: 'Name',
    create: 'Save',
    renameDone: 'Rename',
    cancel: 'Cancel',
    nameTaken: 'A view has this name already.',
    deleteQuestion: (name) => `Delete ${name}?`,
    deleteDetail: 'The listing stays as it is now.',
}

/** Where a catalog holds saved views's words, and the arguments its phrases name. */
export const SAVED_VIEWS_PART: WordsPart<SavedViewsWords> = { id: 'savedViews', words: SAVED_VIEWS_WORDS, args: { deleteQuestion: 'name' } }

/** Saved views's phrases as ICU messages in English, for the catalog. */
export const SAVED_VIEWS_MESSAGES: WordMessages<SavedViewsWords> = { deleteQuestion: 'Delete {name}?' }
