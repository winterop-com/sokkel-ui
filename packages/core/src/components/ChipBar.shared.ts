import type { WordsPart } from '../lib/words'
import type { ChipBarWords } from './ChipBar'

export const CHIP_BAR_WORDS: ChipBarWords = { back: 'Scroll back', forward: 'Scroll forward' }

/** Where a catalog holds a chip bar's words. */
export const CHIP_BAR_PART: WordsPart<ChipBarWords> = { id: 'chipBar', words: CHIP_BAR_WORDS }
