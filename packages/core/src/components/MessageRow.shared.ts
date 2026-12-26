import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { MessageRowWords } from './MessageRow'

export const MESSAGE_ROW_WORDS: MessageRowWords = {
    select: (from) => `Select the message from ${from}`,
    star: 'Star',
    unstar: 'Remove the star',
    unread: 'Unread',
    attachment: 'Has attachments',
    thread: (count) => `${writeCount(count)} messages`,
    drag: (subject) => `Drag ${subject}`,
}

/** Where a catalog holds a message row's words, and the arguments its phrases name. */
export const MESSAGE_ROW_PART: WordsPart<MessageRowWords> = {
    id: 'messageRow',
    words: MESSAGE_ROW_WORDS,
    args: { select: 'from', thread: 'count', drag: 'subject' },
}

/** A message row's phrases as ICU messages in English, for the catalog. */
export const MESSAGE_ROW_MESSAGES: WordMessages<MessageRowWords> = {
    select: 'Select the message from {from}',
    thread: '{count} messages',
    drag: 'Drag {subject}',
}

/** The text from a few words before the first match, so that a match deep in a long text stays in view. */
export function excerpt(text: string, term?: string, lead = 24): string {
    const at = term === undefined || term.trim() === '' ? -1 : text.toLowerCase().indexOf(term.trim().toLowerCase())
    if (at <= lead) return text
    const space = text.lastIndexOf(' ', at - lead)
    return `…${text.slice(space === -1 ? at - lead : space + 1)}`
}
