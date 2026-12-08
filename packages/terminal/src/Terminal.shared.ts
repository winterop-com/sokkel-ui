import { TERMINAL_VIEW_WORDS, TERMINAL_VIEW_PART } from './TerminalView.shared'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { TerminalWords } from './Terminal'

export const TERMINAL_WORDS: TerminalWords = {
    ...TERMINAL_VIEW_WORDS,
    exited: (code) => `exited with ${code}`,
}

/** Where a catalog holds a terminal's words, and the arguments its phrases name; the view's are the view's own. */
export const TERMINAL_PART: WordsPart<TerminalWords> = {
    id: 'terminal',
    words: TERMINAL_WORDS,
    args: { exited: 'code' },
    from: [TERMINAL_VIEW_PART],
}

/** A terminal's phrases as ICU messages in English, for the catalog. */
export const TERMINAL_MESSAGES: WordMessages<TerminalWords> = { exited: 'exited with {code}' }
