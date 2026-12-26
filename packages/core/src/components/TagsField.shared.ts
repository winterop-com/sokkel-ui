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

/** The tags that were not added: the last one that is already in the field, or the first one above the maximum. */
export type TagsRefusal = { kind: 'duplicate'; tag: string } | { kind: 'full'; max: number }

/**
 * Adds each of `raws` in turn to `tags`, after it normalizes it. It skips an empty tag, a tag that
 * is already there and any tag above `max`. It compares each tag with those added before it, so a
 * paste of several tags adds them all in one change.
 */
export function addTags(
    tags: readonly string[],
    raws: readonly string[],
    normalize: (text: string) => string,
    max?: number,
): { next: string[]; refused: TagsRefusal | null } {
    const next = [...tags]
    let refused: TagsRefusal | null = null
    for (const raw of raws) {
        const tag = normalize(raw)
        if (tag === '') continue
        if (next.includes(tag)) refused = { kind: 'duplicate', tag }
        else if (max !== undefined && next.length >= max) {
            refused = { kind: 'full', max }
            break
        } else next.push(tag)
    }
    return { next, refused }
}

/**
 * The highlighted suggestion after a key, from `count` suggestions, or `undefined` for a key that
 * does not move the highlight. The arrow keys stop at the first and the last, as in every list of
 * choices, and Home and End go to them. If there is no highlight, ArrowUp highlights the last one.
 */
export function markAfter(key: string, marked: number, count: number): number | undefined {
    if (count === 0) return undefined
    if (key === 'ArrowDown') return Math.min(marked + 1, count - 1)
    if (key === 'ArrowUp') return marked < 0 ? count - 1 : Math.max(marked - 1, 0)
    if (key === 'Home') return 0
    if (key === 'End') return count - 1
    return undefined
}
