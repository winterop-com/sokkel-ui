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
 * What typing makes of a code before it is checked: lower case, and spaces and underscores as
 * hyphens. "Nightly Export" becomes "nightly-export"; nothing a person typed on purpose is removed.
 */
export function normalizeCode(text: string): string {
    return text.toLowerCase().replace(/[\s_]+/g, '-')
}

/** Why a code is refused, said as the one thing to change, or null when it is a code. */
export function codeProblem(code: string, words: CodeWords = CODE_WORDS): string | null {
    if (code === '') return null
    if (!/^[a-z]/.test(code)) return words.startWithLetter
    if (!/^[a-z][a-z0-9-]*$/.test(code)) return words.onlyAllowed
    return null
}
