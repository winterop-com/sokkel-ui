import type { WordsPart, WordMessages } from '../lib/words'
import type { DocumentTabsWords } from './DocumentTabs'

export const DOCUMENT_TABS_WORDS: DocumentTabsWords = {
    label: 'Open documents',
    close: (label) => `Close ${label}`,
    unsaved: 'Not saved yet',
}

/** Where a catalog holds a row of document tabs' words, and the arguments its phrases name. */
export const DOCUMENT_TABS_PART: WordsPart<DocumentTabsWords> = { id: 'documentTabs', words: DOCUMENT_TABS_WORDS, args: { close: 'label' } }

/** A row of document tabs' phrases as ICU messages in English, for the catalog. */
export const DOCUMENT_TABS_MESSAGES: WordMessages<DocumentTabsWords> = {
    close: 'Close {label}',
}
