import type { WordsPart } from '../lib/words'
import type { LogViewWords } from './LogView'

export const LOG_VIEW_WORDS: LogViewWords = { empty: 'Nothing logged yet.', jump: 'Jump to newest' }

/** Where a catalog holds a log view's words. */
export const LOG_VIEW_PART: WordsPart<LogViewWords> = { id: 'logView', words: LOG_VIEW_WORDS }
