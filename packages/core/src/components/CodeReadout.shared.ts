import type { WordsPart } from '../lib/words'
import type { CodeReadoutWords } from './CodeReadout'
import { COPY_BUTTON_PART, COPY_BUTTON_WORDS } from './CopyButton.shared'

export const CODE_READOUT_WORDS: CodeReadoutWords = { expired: 'Expired', ...COPY_BUTTON_WORDS }

/** Where a catalog holds the words of a code readout. The words of its copy button are in the entry for that button. */
export const CODE_READOUT_PART: WordsPart<CodeReadoutWords> = { id: 'codeReadout', words: CODE_READOUT_WORDS, from: [COPY_BUTTON_PART] }

/** The characters of a code in groups of `size`, so that they are easy to read. Without a size, there is one group. */
export function codeChunks(code: string, size?: number): string[] {
    const characters = [...code]
    if (size === undefined || size < 1 || size >= characters.length) return [code]
    const chunks: string[] = []
    for (let at = 0; at < characters.length; at += size) chunks.push(characters.slice(at, at + size).join(''))
    return chunks
}

/** A code in the form for a screen reader: one character at a time. Thus a screen reader does not read `481226` as a number. */
export function spokenCode(code: string): string {
    return [...code.replace(/\s+/g, '')].join(' ')
}
