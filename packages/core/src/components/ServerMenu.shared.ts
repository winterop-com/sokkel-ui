import type { WordsPart, WordMessages } from '../lib/words'
import type { ServerMenuWords } from './ServerMenu'

export const SERVER_MENU_WORDS: ServerMenuWords = {
    up: 'Connected',
    down: 'Not answering',
    checking: 'Checking',
    check: 'Check again',
    label: 'Server',
    checkedAt: (ago) => `Checked ${ago}`,
}

/** Where a catalog holds a server menu's words, and the arguments its phrases name. */
export const SERVER_MENU_PART: WordsPart<ServerMenuWords> = { id: 'serverMenu', words: SERVER_MENU_WORDS, args: { checkedAt: 'ago' } }

/** A server menu's phrases as ICU messages in English, for the catalog. */
export const SERVER_MENU_MESSAGES: WordMessages<ServerMenuWords> = { checkedAt: 'Checked {ago}' }
