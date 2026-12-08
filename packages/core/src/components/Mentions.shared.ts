import type { WordsPart } from '../lib/words'
import type { MentionWords } from './Mentions'

export const MENTION_WORDS: MentionWords = {
    label: 'People to mention',
    empty: 'No one by that name',
    searching: 'Searching',
}

/** Where a catalog holds the mention suggestions's words. */
export const MENTION_PART: WordsPart<MentionWords> = { id: 'mention', words: MENTION_WORDS }
