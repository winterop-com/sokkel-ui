import type { WordsPart } from '../../lib/words'
import type { DialogWords } from './dialog'

export const DIALOG_WORDS: DialogWords = { close: 'Close' }

/** Where a catalog holds a dialog's words. */
export const DIALOG_PART: WordsPart<DialogWords> = { id: 'dialog', words: DIALOG_WORDS }
