import { writeCount } from '@winterop-com/sokkel-ui/lib/numbers'
import type { WordMessages, WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { ChapterBadgeWords } from './ChapterBadge'

export const CHAPTER_BADGE_WORDS: ChapterBadgeWords = {
    chapterOf: (number, count, title) =>
        title === undefined
            ? `Chapter ${writeCount(number)} of ${writeCount(count)}`
            : `Chapter ${writeCount(number)} of ${writeCount(count)}: ${title}`,
}

/** Where a catalog holds a chapter badge's words, and the arguments its phrases name. */
export const CHAPTER_BADGE_PART: WordsPart<ChapterBadgeWords> = {
    id: 'chapterBadge',
    words: CHAPTER_BADGE_WORDS,
    args: { chapterOf: 'number count title' },
}

/** A chapter badge's phrases as ICU messages in English, for the catalog. */
export const CHAPTER_BADGE_MESSAGES: WordMessages<ChapterBadgeWords> = {
    chapterOf: '{title, select, undefined {Chapter {number} of {count}} other {Chapter {number} of {count}: {title}}}',
}

/** Where each segment stands against the chapter playing: played, playing or still to come. */
export type ChapterSegment = 'past' | 'current' | 'later'

/** The segments of `count` chapters with the chapter `index` playing, counted from 0. */
export function chapterSegments(index: number, count: number): ChapterSegment[] {
    return Array.from({ length: Math.max(0, count) }, (_, at) => (at < index ? 'past' : at === index ? 'current' : 'later'))
}
