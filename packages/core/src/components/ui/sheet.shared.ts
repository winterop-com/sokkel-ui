import type { WordsPart } from '../../lib/words'
import type { SheetWords } from './sheet'

export const SHEET_WORDS: SheetWords = { close: 'Close' }

/** Where a catalog holds a sheet's words. */
export const SHEET_PART: WordsPart<SheetWords> = { id: 'sheet', words: SHEET_WORDS }
