import { writeCount } from '../lib/numbers'
import { ISSUE_WORDS, ISSUE_PART } from './IssueMark.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { RepeatedGroupWords } from './RepeatedGroup'

export const REPEATED_GROUP_WORDS: RepeatedGroupWords = {
    add: 'Add',
    remove: 'Remove',
    moveUp: 'Move up',
    moveDown: 'Move down',
    item: (place) => `Item ${writeCount(place)}`,
    itemAction: (action, item) => `${action}: ${item}`,
    first: 'Already first',
    last: 'Already last',
    required: 'required',
    ...ISSUE_WORDS,
}

/** Where a catalog holds a repeated group's words. */
export const REPEATED_GROUP_PART: WordsPart<RepeatedGroupWords> = {
    id: 'repeatedGroup',
    words: REPEATED_GROUP_WORDS,
    from: [ISSUE_PART],
    args: { item: 'place', itemAction: 'action item' },
}

/** A repeated group's phrases as ICU messages in English, for the catalog. */
export const REPEATED_GROUP_MESSAGES: WordMessages<RepeatedGroupWords> = { item: 'Item {place, number}', itemAction: '{action}: {item}' }
