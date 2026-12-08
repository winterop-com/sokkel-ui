import type { WordsPart, WordMessages } from '../../lib/words'
import type { SeriesScopeDialogWords } from './SeriesScopeDialog'

export const SERIES_SCOPE_DIALOG_WORDS: SeriesScopeDialogWords = {
    title: (action, event) => (action === 'delete' ? `Delete ${event}?` : `Change ${event}?`),
    question: 'It repeats. Which of its events?',
    this: 'This event',
    following: 'This and the following events',
    all: 'All events',
    change: 'Save',
    delete: 'Delete',
}

/** Where a catalog holds a series scope dialog's words, and the arguments its phrases name. */
export const SERIES_SCOPE_DIALOG_PART: WordsPart<SeriesScopeDialogWords> = {
    id: 'seriesScopeDialog',
    words: SERIES_SCOPE_DIALOG_WORDS,
    args: { title: 'action event' },
}

/** A series scope dialog's phrases as ICU messages in English, for the catalog. */
export const SERIES_SCOPE_DIALOG_MESSAGES: WordMessages<SeriesScopeDialogWords> = {
    title: '{action, select, delete {Delete {event}?} other {Change {event}?}}',
}
