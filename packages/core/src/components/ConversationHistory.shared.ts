import type { WordsPart, WordMessages } from '../lib/words'
import type { ConversationHistoryWords, ConversationEntry } from './ConversationHistory'

export const CONVERSATION_HISTORY_WORDS: ConversationHistoryWords = {
    pinned: 'Pinned',
    today: 'Today',
    earlier: 'Earlier',
    rename: 'Rename',
    pin: 'Pin',
    unpin: 'Unpin',
    delete: 'Delete',
    deleteQuestion: (title) => `Delete ${title}?`,
    deleteDetail: 'The conversation and everything in it is removed for good.',
    title: 'Title',
    empty: 'No conversations yet.',
}

/** Where a catalog holds a conversation history's words, and the arguments its phrases name. */
export const CONVERSATION_HISTORY_PART: WordsPart<ConversationHistoryWords> = {
    id: 'conversationHistory',
    words: CONVERSATION_HISTORY_WORDS,
    args: { deleteQuestion: 'title' },
}

/** A conversation history's phrases as ICU messages in English, for the catalog. */
export const CONVERSATION_HISTORY_MESSAGES: WordMessages<ConversationHistoryWords> = { deleteQuestion: 'Delete {title}?' }

type Group = 'pinned' | 'today' | 'earlier'

/** The start of the day `now` falls in, in the local time zone. */
function startOfDay(now: number): number {
    const day = new Date(now)
    day.setHours(0, 0, 0, 0)
    return day.getTime()
}

/** The group of a conversation: first the pinned ones, then those of today, then the others. */
export function conversationGroup(entry: ConversationEntry, now: number): Group {
    if (entry.pinned === true) return 'pinned'
    return entry.time >= startOfDay(now) ? 'today' : 'earlier'
}

/** The time of a conversation, in a locale: the hour for today, the day for this year, and the date for an earlier year. */
export function conversationTime(time: number, now: number, locale = 'en-US'): string {
    if (time >= startOfDay(now)) return new Date(time).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
    const sameYear = new Date(time).getFullYear() === new Date(now).getFullYear()
    return new Date(time).toLocaleDateString(locale, sameYear ? { month: 'short', day: 'numeric' } : { dateStyle: 'medium' })
}
