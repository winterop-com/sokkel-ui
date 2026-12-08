import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { MediaActionsWords } from './MediaActions'

const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export const MEDIA_ACTIONS_WORDS: MediaActionsWords = {
    like: 'Like',
    dislike: 'Dislike',
    more: 'More',
    count: (count) => short.format(count),
}

/** Where a catalog holds a media item's actions' words, and the arguments its phrases name. */
export const MEDIA_ACTIONS_PART: WordsPart<MediaActionsWords> = { id: 'mediaActions', words: MEDIA_ACTIONS_WORDS, args: { count: 'count' } }

/** A media item's actions' phrases as ICU messages in English, for the catalog. */
export const MEDIA_ACTIONS_MESSAGES: WordMessages<MediaActionsWords> = { count: '{count, number, ::compact-short .#}' }
