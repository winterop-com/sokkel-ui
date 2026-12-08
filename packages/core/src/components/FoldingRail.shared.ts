import type { WordsPart } from '../lib/words'
import type { FoldingRailWords } from './FoldingRail'

export const FOLDING_RAIL_WORDS: FoldingRailWords = { fold: 'Fold', unfold: 'Unfold', resize: 'Resize' }

/** Where a catalog holds a folding rail's words. */
export const FOLDING_RAIL_PART: WordsPart<FoldingRailWords> = { id: 'foldingRail', words: FOLDING_RAIL_WORDS }
