import type { WordsPart } from '../lib/words'
import type { CodeWords } from './CodeField'

export const CODE_WORDS: CodeWords = {
    label: 'Code',
    startWithLetter: 'Start with a letter.',
    onlyAllowed: 'Use only letters, digits and hyphens.',
    required: 'required',
}

/** Where a catalog holds a code field's words. */
export const CODE_PART: WordsPart<CodeWords> = { id: 'code', words: CODE_WORDS }

/**
 * The change that a code field makes to typed text before the check. It makes the text lower case,
 * and turns spaces and underscores into hyphens. "Nightly Export" becomes "nightly-export". It does
 * not remove any character that a person typed on purpose.
 */
export function normalizeCode(text: string): string {
    return text.toLowerCase().replace(/[\s_]+/g, '-')
}

/** Why a code is refused, as the one thing to change. The result is null when the code is valid. */
export function codeProblem(code: string, words: CodeWords = CODE_WORDS): string | null {
    if (code === '') return null
    if (!/^[a-z]/.test(code)) return words.startWithLetter
    if (!/^[a-z][a-z0-9-]*$/.test(code)) return words.onlyAllowed
    return null
}
