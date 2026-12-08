import type { WordsPart, WordMessages } from '../lib/words'
import type { JsonTreeWords } from './JsonTree'

export const JSON_TREE_WORDS: JsonTreeWords = {
    keys: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'key' : 'keys'}`,
    items: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'item' : 'items'}`,
    more: (count) => `Show ${count.toLocaleString('en-US')} more`,
}

/** Where a catalog holds a JSON tree's words, and the arguments its phrases name. */
export const JSON_TREE_PART: WordsPart<JsonTreeWords> = {
    id: 'jsonTree',
    words: JSON_TREE_WORDS,
    args: { keys: 'count', items: 'count', more: 'count' },
}

/** A JSON tree's phrases as ICU messages in English, for the catalog. */
export const JSON_TREE_MESSAGES: WordMessages<JsonTreeWords> = {
    keys: '{count, plural, one {# key} other {# keys}}',
    items: '{count, plural, one {# item} other {# items}}',
    more: 'Show {count, number} more',
}
