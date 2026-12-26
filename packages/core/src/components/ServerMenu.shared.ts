import type { StatusColor, StatusMap } from '../lib/status'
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

/** The colors that mean the server is healthy. With `quiet`, the face shows no words while its state has one of these colors. */
export const SERVER_WELL: ReadonlySet<StatusColor> = new Set(['good', 'succeeded'])

/**
 * The states of a server with their words and colors. They are up, down and checking, then the
 * app's own states, which can change those three.
 */
export function serverStates(words: Pick<ServerMenuWords, 'up' | 'down' | 'checking'>, states?: StatusMap): StatusMap {
    return {
        up: { label: words.up, color: 'succeeded' },
        down: { label: words.down, color: 'failed' },
        checking: { label: words.checking, color: 'skipped', live: true },
        ...states,
    }
}
