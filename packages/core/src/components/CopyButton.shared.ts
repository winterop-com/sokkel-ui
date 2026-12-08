import type { WordsPart } from '../lib/words'
import type { CopyButtonWords } from './CopyButton'

export const COPY_BUTTON_WORDS: CopyButtonWords = { copy: 'Copy', copied: 'Copied' }

/** Where a catalog holds a copy button's words. */
export const COPY_BUTTON_PART: WordsPart<CopyButtonWords> = { id: 'copyButton', words: COPY_BUTTON_WORDS }
