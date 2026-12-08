import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { MapFollowWords } from './MapFollow'

export const MAP_FOLLOW_WORDS: MapFollowWords = {
    following: (name) => `Following ${name}`,
    release: 'Stop following',
}

/** Where a catalog holds a follow banner's words, and the arguments its phrases name. */
export const MAP_FOLLOW_PART: WordsPart<MapFollowWords> = { id: 'mapFollow', words: MAP_FOLLOW_WORDS, args: { following: 'name' } }

/** A follow banner's phrases as ICU messages in English, for the catalog. */
export const MAP_FOLLOW_MESSAGES: WordMessages<MapFollowWords> = {
    following: 'Following {name}',
}
