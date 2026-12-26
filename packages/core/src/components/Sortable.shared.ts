import type { WordsPart, WordMessages } from '../lib/words'
import type { SortableWords, SortableLayout } from './Sortable'

export const SORTABLE_WORDS: SortableWords = {
    move: (item) => `Move ${item}`,
    moved: (item, place, count) => `${item} moved to ${place.toLocaleString('en-US')} of ${count.toLocaleString('en-US')}`,
}

/** Where a catalog holds a sortable list's words, and the arguments its phrases name. */
export const SORTABLE_PART: WordsPart<SortableWords> = {
    id: 'sortable',
    words: SORTABLE_WORDS,
    args: { move: 'item', moved: 'item place count' },
}

/** A sortable list's phrases as ICU messages in English, for the catalog. */
export const SORTABLE_MESSAGES: WordMessages<SortableWords> = {
    move: 'Move {item}',
    moved: '{item} moved to {place, number} of {count, number}',
}

/**
 * The step of the focused item for a key. ArrowUp, and in a grid also ArrowLeft, moves it back
 * (-1). ArrowDown, and in a grid also ArrowRight, moves it forward (1). Any other key does not move
 * it (0).
 */
export function sortableStep(key: string, layout: SortableLayout): -1 | 0 | 1 {
    if (key === 'ArrowUp' || (layout === 'grid' && key === 'ArrowLeft')) return -1
    if (key === 'ArrowDown' || (layout === 'grid' && key === 'ArrowRight')) return 1
    return 0
}
