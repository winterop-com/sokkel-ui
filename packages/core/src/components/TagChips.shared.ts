import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { TagChipsWords } from './TagChips'

export const TAG_CHIPS_WORDS: TagChipsWords = {
    more: (count) => `+${count.toLocaleString('en-US')}`,
    rest: (count, tags) => `${writeCount(count)} more: ${tags}`,
}

/** Where a catalog holds a row of tag chips' words, and the arguments its phrases name. */
export const TAG_CHIPS_PART: WordsPart<TagChipsWords> = {
    id: 'tagChips',
    words: TAG_CHIPS_WORDS,
    args: { more: 'count', rest: 'count tags' },
}

/** A row of tag chips' phrases as ICU messages in English, for the catalog. */
export const TAG_CHIPS_MESSAGES: WordMessages<TagChipsWords> = { more: '+{count, number}', rest: '{count} more: {tags}' }

/**
 * How many chips of these widths fit a room, the gap between each two, with room kept for the
 * chip that counts the rest whenever some are left out.
 */
export function fitCount(widths: readonly number[], room: number, gap: number, moreWidth: number): number {
    const all = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1)
    if (all <= room) return widths.length
    let used = moreWidth
    let count = 0
    for (const width of widths) {
        if (used + gap + width > room) break
        used += gap + width
        count += 1
    }
    return count
}
