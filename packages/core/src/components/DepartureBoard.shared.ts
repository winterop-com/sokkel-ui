import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { DepartureBoardWords } from './DepartureBoard'

export const DEPARTURE_BOARD_WORDS: DepartureBoardWords = {
    title: 'Departures',
    track: 'Track',
    cancelled: 'Cancelled',
    replaced: 'Replacement bus',
    changed: 'New track',
    delayed: (time) => `New time ${time}`,
    via: 'via',
    empty: 'No departures',
    more: (count) => `and ${writeCount(count)} more`,
}

/** Where a catalog holds a departure board's words, and the arguments its phrases name. */
export const DEPARTURE_BOARD_PART: WordsPart<DepartureBoardWords> = {
    id: 'departureBoard',
    words: DEPARTURE_BOARD_WORDS,
    args: { delayed: 'time', more: 'count' },
}

/** A departure board's phrases as ICU messages in English, for the catalog. */
export const DEPARTURE_BOARD_MESSAGES: WordMessages<DepartureBoardWords> = {
    delayed: 'New time {time}',
    more: 'and {count} more',
}
