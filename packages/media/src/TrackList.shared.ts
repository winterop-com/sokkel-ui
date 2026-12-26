import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { TrackListWords } from './TrackList'

export const TRACK_LIST_WORDS: TrackListWords = {
    play: (title) => `Play ${title}`,
    playing: 'Now playing',
    disc: (disc) => `Disc ${String(disc)}`,
}

/** Where a catalog holds a track list's words, and the arguments its phrases name. */
export const TRACK_LIST_PART: WordsPart<TrackListWords> = {
    id: 'trackList',
    words: TRACK_LIST_WORDS,
    args: { play: 'title', disc: 'disc' },
}

/** A track list's phrases as ICU messages in English, for the catalog. */
export const TRACK_LIST_MESSAGES: WordMessages<TrackListWords> = { play: 'Play {title}', disc: 'Disc {disc}' }

/** The number of tracks above which a list draws only the rows in view, and a few around them. `windowed` can change this. */
export const TRACK_WINDOW_FROM = 200
