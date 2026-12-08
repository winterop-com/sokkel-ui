import type { WordsPart, WordMessages } from '../lib/words'
import type { TrackCardWords } from './TrackCard'

export const TRACK_CARD_WORDS: TrackCardWords = {
    changeAffiliation: (affiliation) => `Affiliation: ${affiliation}. Change`,
}

/** Where a catalog holds a track card's words, and the arguments its phrases name. */
export const TRACK_CARD_PART: WordsPart<TrackCardWords> = {
    id: 'trackCard',
    words: TRACK_CARD_WORDS,
    args: { changeAffiliation: 'affiliation' },
}

/** A track card's phrases as ICU messages in English, for the catalog. */
export const TRACK_CARD_MESSAGES: WordMessages<TrackCardWords> = {
    changeAffiliation: 'Affiliation: {affiliation}. Change',
}
