import { EDIT_WORDS, EDIT_PART } from '../lib/edit'
import type { WordsPart } from '../lib/words'
import type { InlineEditWords } from './InlineEdit'

export const INLINE_EDIT_WORDS: InlineEditWords = { ...EDIT_WORDS, edit: 'Edit', empty: 'Empty' }

/** Where a catalog holds an inline edit's words. */
export const INLINE_EDIT_PART: WordsPart<InlineEditWords> = { id: 'inlineEdit', words: INLINE_EDIT_WORDS, from: [EDIT_PART] }
