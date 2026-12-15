import type { WordsPart } from '../lib/words'
import type { CodeReadoutWords } from './CodeReadout'
import { COPY_BUTTON_PART, COPY_BUTTON_WORDS } from './CopyButton.shared'

export const CODE_READOUT_WORDS: CodeReadoutWords = { expired: 'Expired', ...COPY_BUTTON_WORDS }

/** Where a catalog holds a read-out code's words; its copy button's are the button's own. */
export const CODE_READOUT_PART: WordsPart<CodeReadoutWords> = { id: 'codeReadout', words: CODE_READOUT_WORDS, from: [COPY_BUTTON_PART] }

/** A code's characters in groups of `size` for reading by eye, or as one group without a size. */
export function codeChunks(code: string, size?: number): string[] {
    const characters = [...code]
    if (size === undefined || size < 1 || size >= characters.length) return [code]
    const chunks: string[] = []
    for (let at = 0; at < characters.length; at += size) chunks.push(characters.slice(at, at + size).join(''))
    return chunks
}

/** A code as a screen reader should say it: one character at a time, so `481226` is not read as a number. */
export function spokenCode(code: string): string {
    return [...code.replace(/\s+/g, '')].join(' ')
}
