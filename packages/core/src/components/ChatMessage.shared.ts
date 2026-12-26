import type { WordsPart, WordMessages } from '../lib/words'
import { type ReactNode, isValidElement } from 'react'
import type { ChatMessageWords, ChatPerson, ChatNewDividerWords } from './ChatMessage'

export const CHAT_MESSAGE_WORDS: ChatMessageWords = {
    edited: '(edited)',
    editedAt: (when) => `Edited ${when}`,
    react: 'Add a reaction',
    reply: 'Reply in thread',
    more: 'More actions',
    replies: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'reply' : 'replies'}`,
    lastReply: (when) => `Last reply ${when}`,
    viewThread: 'View thread',
    player: {},
    dragFile: (name) => `Drag ${name}`,
    editLabel: 'Edit message',
    cancelEdit: 'Cancel',
    saveEdit: 'Save',
    editKeys: 'Escape to cancel, Enter to save',
    lightbox: {},
}

/** Where a catalog holds a chat message's words, and the arguments its phrases name. */
export const CHAT_MESSAGE_PART: WordsPart<ChatMessageWords> = {
    id: 'chatMessage',
    words: CHAT_MESSAGE_WORDS,
    args: { editedAt: 'when', replies: 'count', lastReply: 'when', dragFile: 'name' },
}

/** A chat message's phrases as ICU messages in English, for the catalog. */
export const CHAT_MESSAGE_MESSAGES: WordMessages<ChatMessageWords> = {
    editedAt: 'Edited {when}',
    replies: '{count, plural, one {# reply} other {# replies}}',
    lastReply: 'Last reply {when}',
    dragFile: 'Drag {name}',
}

/** Whether a member is a person with a name, and not a picture as a node. */
export function isChatPerson(who: ReactNode | ChatPerson): who is ChatPerson {
    return typeof who === 'object' && who !== null && !isValidElement(who) && 'name' in who && typeof who.name === 'string'
}

export const CHAT_NEW_DIVIDER_WORDS: ChatNewDividerWords = { label: 'New' }

/** Where a catalog holds the words of the rule at the start of the unread messages. */
export const CHAT_NEW_DIVIDER_PART: WordsPart<ChatNewDividerWords> = { id: 'chatNewDivider', words: CHAT_NEW_DIVIDER_WORDS }
