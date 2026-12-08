import type { WordsPart } from '../../lib/words'
import type { CodeBlockWords } from './code-block'

export const CODE_BLOCK_WORDS: CodeBlockWords = { copy: 'Copy', copied: 'Copied' }

/** Where a catalog holds a code block's words. */
export const CODE_BLOCK_PART: WordsPart<CodeBlockWords> = { id: 'codeBlock', words: CODE_BLOCK_WORDS }
