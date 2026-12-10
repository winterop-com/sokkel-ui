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

/** What adding tags left out: the last one already in, or the first one past the maximum. */
export type TagsRefusal = { kind: 'duplicate'; tag: string } | { kind: 'full'; max: number }

/**
 * Adds each of `raws` in turn to `tags`, normalized, skipping an empty one, one already in and any
 * past `max`, each checked against the tags added before it, so a paste of several adds them all in
 * one change.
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
 * The suggestion marked after a key, of `count` offered, or `undefined` for a key that moves no
 * mark. The arrows stop at the first and the last, as every list of choices does, and Home and End
 * reach them; ArrowUp with none marked marks the last.
 */
export function markAfter(key: string, marked: number, count: number): number | undefined {
    if (count === 0) return undefined
    if (key === 'ArrowDown') return Math.min(marked + 1, count - 1)
    if (key === 'ArrowUp') return marked < 0 ? count - 1 : Math.max(marked - 1, 0)
    if (key === 'Home') return 0
    if (key === 'End') return count - 1
    return undefined
}
