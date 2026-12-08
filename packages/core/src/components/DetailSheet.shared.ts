import type { WordsPart } from '../lib/words'
import type { DetailSheetWords } from './DetailSheet'

export const DETAIL_SHEET_WORDS: DetailSheetWords = { close: 'Close', resize: 'Resize the sheet' }

/** Where a catalog holds a detail sheet's words. */
export const DETAIL_SHEET_PART: WordsPart<DetailSheetWords> = { id: 'detailSheet', words: DETAIL_SHEET_WORDS }
