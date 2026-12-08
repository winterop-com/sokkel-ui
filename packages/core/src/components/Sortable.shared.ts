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
 * Where a key moves the focused item: back (-1) on ArrowUp, and on ArrowLeft in a grid; on (1) on
 * ArrowDown, and on ArrowRight in a grid; nowhere (0) on any other key.
 */
export function sortableStep(key: string, layout: SortableLayout): -1 | 0 | 1 {
    if (key === 'ArrowUp' || (layout === 'grid' && key === 'ArrowLeft')) return -1
    if (key === 'ArrowDown' || (layout === 'grid' && key === 'ArrowRight')) return 1
    return 0
}
