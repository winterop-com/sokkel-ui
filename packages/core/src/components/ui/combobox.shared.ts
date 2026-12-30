import type { WordsPart } from '../../lib/words'
import type { ComboboxWords } from './combobox'

export const COMBOBOX_WORDS: ComboboxWords = { open: 'Show the choices', clear: 'Clear', remove: 'Remove' }

/** Where a catalog holds a combobox's words. */
export const COMBOBOX_PART: WordsPart<ComboboxWords> = { id: 'combobox', words: COMBOBOX_WORDS }
