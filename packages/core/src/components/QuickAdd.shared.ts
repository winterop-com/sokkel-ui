import { ISSUE_WORDS, ISSUE_PART } from './IssueMark.shared'
import type { WordsPart } from '../lib/words'
import type { QuickAddWords } from './QuickAdd'

export const QUICK_ADD_WORDS: QuickAddWords = { add: 'Add', adding: 'Adding', failed: 'Could not add', placeholder: 'Add', ...ISSUE_WORDS }

/** Where a catalog holds a quick add's words. */
export const QUICK_ADD_PART: WordsPart<QuickAddWords> = { id: 'quickAdd', words: QUICK_ADD_WORDS, from: [ISSUE_PART] }
