import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { TagsFieldWords } from './TagsField'

export const TAGS_FIELD_WORDS: TagsFieldWords = {
    ...FIELD_WORDS,
    remove: (tag) => `Remove ${tag}`,
    duplicate: (tag) => `${tag} is in already`,
    full: (count) => (count === 1 ? 'Up to 1 tag' : `Up to ${count.toLocaleString('en-US')} tags`),
    suggestions: 'Suggestions',
}

/** Where a catalog holds a tags field's words, and the arguments its phrases name. */
export const TAGS_FIELD_PART: WordsPart<TagsFieldWords> = {
    id: 'tagsField',
    words: TAGS_FIELD_WORDS,
    args: { remove: 'tag', duplicate: 'tag', full: 'count' },
    from: [FIELD_PART],
}

/** A tags field's phrases as ICU messages in English, for the catalog. */
export const TAGS_FIELD_MESSAGES: WordMessages<TagsFieldWords> = {
    remove: 'Remove {tag}',
    duplicate: '{tag} is in already',
    full: 'Up to {count, plural, one {# tag} other {# tags}}',
}
