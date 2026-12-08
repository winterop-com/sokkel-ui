import type { WordsPart, WordMessages } from '../lib/words'
import type { RatingWords } from './Rating'

export const RATING_WORDS: RatingWords = {
    star: (count, total) => `${count.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} ${count === 1 ? 'star' : 'stars'}`,
    rated: (stars, total) => `Rated ${stars} of ${total.toLocaleString('en-US')}`,
}

/** Where a catalog holds a rating's words, and the arguments its phrases name. */
export const RATING_PART: WordsPart<RatingWords> = {
    id: 'rating',
    words: RATING_WORDS,
    args: { star: 'count total', rated: 'stars total' },
}

/** A rating's phrases as ICU messages in English, for the catalog. */
export const RATING_MESSAGES: WordMessages<RatingWords> = {
    star: '{count, plural, one {# of {total} star} other {# of {total} stars}}',
    rated: 'Rated {stars} of {total}',
}
