import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { DraggableTrackListWords } from './DraggableTrackList'

export const DRAGGABLE_TRACK_LIST_WORDS: Pick<DraggableTrackListWords, 'drag'> = { drag: (title) => `Drag ${title}` }

/** Where a catalog holds a draggable track list's own words, and the arguments its phrases name. */
export const DRAGGABLE_TRACK_LIST_PART: WordsPart<Pick<DraggableTrackListWords, 'drag'>> = {
    id: 'draggableTrackList',
    words: DRAGGABLE_TRACK_LIST_WORDS,
    args: { drag: 'title' },
}

/** A draggable track list's phrases as ICU messages in English, for the catalog. */
export const DRAGGABLE_TRACK_LIST_MESSAGES: WordMessages<Pick<DraggableTrackListWords, 'drag'>> = { drag: 'Drag {title}' }
