import { writeCount } from '@winterop-com/sokkel-ui/lib/numbers'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { ReorderableTrackListWords } from './ReorderableTrackList'

export const REORDERABLE_TRACK_LIST_WORDS: Pick<ReorderableTrackListWords, 'move' | 'moved'> = {
    move: (title) => `Move ${title}`,
    moved: (title, place, count) => `${title} moved to ${writeCount(place)} of ${writeCount(count)}`,
}

/** Where a catalog holds a reorderable track list's own words, and the arguments its phrases name. */
export const REORDERABLE_TRACK_LIST_PART: WordsPart<Pick<ReorderableTrackListWords, 'move' | 'moved'>> = {
    id: 'reorderableTrackList',
    words: REORDERABLE_TRACK_LIST_WORDS,
    args: { move: 'title', moved: 'title place count' },
}

/** A reorderable track list's phrases as ICU messages in English, for the catalog. */
export const REORDERABLE_TRACK_LIST_MESSAGES: WordMessages<Pick<ReorderableTrackListWords, 'move' | 'moved'>> = {
    move: 'Move {title}',
    moved: '{title} moved to {place} of {count}',
}
