import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { TerminalViewWords } from './TerminalView'

export const TERMINAL_VIEW_WORDS: TerminalViewWords = { copy: 'Copy', copied: 'Copied', clear: 'Clear', latest: 'Jump to latest' }

/** Where a catalog holds a terminal view's words. */
export const TERMINAL_VIEW_PART: WordsPart<TerminalViewWords> = { id: 'terminalView', words: TERMINAL_VIEW_WORDS }
