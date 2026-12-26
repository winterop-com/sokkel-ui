import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { FilePreviewWords } from './FilePreview'

export const FILE_PREVIEW_WORDS: FilePreviewWords = {
    rows: (shown, total, all) =>
        all ? `${writeCount(total)} ${total === 1 ? 'row' : 'rows'}` : `First ${writeCount(shown)} of ${writeCount(total)} rows`,
    firstRows: (shown) => `First ${writeCount(shown)} rows`,
    unreadable: 'This JSON does not parse. Its text is shown.',
    none: 'No preview for this kind of file.',
    cut: 'Only the start of this file is shown.',
    open: 'Open the PDF',
    noViewer: 'This browser cannot show a PDF here.',
}

/** Where a catalog holds a file preview's words, and the arguments its phrases name. */
export const FILE_PREVIEW_PART: WordsPart<FilePreviewWords> = {
    id: 'filePreview',
    words: FILE_PREVIEW_WORDS,
    args: { rows: 'shown total all', firstRows: 'shown' },
}

/** A file preview's phrases as ICU messages in English, for the catalog. */
export const FILE_PREVIEW_MESSAGES: WordMessages<FilePreviewWords> = {
    rows: '{all, select, true {{total, plural, one {# row} other {# rows}}} other {First {shown} of {total} rows}}',
    firstRows: 'First {shown} rows',
}

/**
 * The cells of a CSV text. Commas separate the cells. Double quotes enclose a cell that contains
 * commas or doubled quotes. With `limit`, it stops after that number of rows.
 */
export function parseCsv(text: string, limit = Infinity): string[][] {
    const rows: string[][] = []
    let row: string[] = []
    let cell = ''
    let quoted = false
    for (let i = 0; i < text.length; i += 1) {
        const char = text[i]
        if (quoted) {
            if (char === '"' && text[i + 1] === '"') {
                cell += '"'
                i += 1
            } else if (char === '"') quoted = false
            else cell += char
        } else if (char === '"') quoted = true
        else if (char === ',') {
            row.push(cell)
            cell = ''
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && text[i + 1] === '\n') i += 1
            row.push(cell)
            rows.push(row)
            row = []
            cell = ''
            if (rows.length >= limit) return rows
        } else cell += char
    }
    if (cell !== '' || row.length > 0) {
        row.push(cell)
        rows.push(row)
    }
    return rows
}

/**
 * Whether an address is safe to show in a frame and to open in a tab. It must be a relative URL, or
 * a URL on http, https or blob. The function reads the address as the browser does, so a tab or a
 * newline inside `javascript:` does not hide it.
 */
export function framable(src: string): boolean {
    try {
        return ['http:', 'https:', 'blob:'].includes(new URL(src, 'https://relative.invalid/').protocol)
    } catch {
        return false
    }
}
