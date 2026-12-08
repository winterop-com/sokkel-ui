import type { WordsPart } from '../lib/words'
import type { DockWords } from './Dock'

export const DOCK_WORDS: DockWords = {
    fold: 'Fold the panel',
    unfold: 'Unfold the panel',
    resize: 'Resize the panel',
}

/** Where a catalog holds a dock's words. */
export const DOCK_PART: WordsPart<DockWords> = { id: 'dock', words: DOCK_WORDS }
