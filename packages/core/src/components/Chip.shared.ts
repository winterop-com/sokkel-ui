import type { WordsPart } from '../lib/words'
import type { ChipWords } from './Chip'

export const CHIP_WORDS: ChipWords = { remove: 'Remove', newTab: 'opens in a new tab' }

/** Where a catalog holds a chip's words. */
export const CHIP_PART: WordsPart<ChipWords> = { id: 'chip', words: CHIP_WORDS }
