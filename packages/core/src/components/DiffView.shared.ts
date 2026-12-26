import type { WordsPart, WordMessages } from '../lib/words'
import type { DiffLine, DiffRow, DiffViewWords } from './DiffView'

/** The lines that change `before` into `after`, from the longest sequence of lines that the two share. */
export function diffLines(before: string, after: string): DiffLine[] {
    const a = before === '' ? [] : before.replace(/\n$/, '').split('\n')
    const b = after === '' ? [] : after.replace(/\n$/, '').split('\n')
    const rows = a.length + 1
    const cols = b.length + 1
    const shared = new Uint32Array(rows * cols)
    for (let i = a.length - 1; i >= 0; i -= 1) {
        for (let j = b.length - 1; j >= 0; j -= 1) {
            shared[i * cols + j] =
                a[i] === b[j] ? shared[(i + 1) * cols + j + 1] + 1 : Math.max(shared[(i + 1) * cols + j], shared[i * cols + j + 1])
        }
    }
    const out: DiffLine[] = []
    let i = 0
    let j = 0
    while (i < a.length && j < b.length) {
        if (a[i] === b[j]) {
            out.push({ kind: 'same', text: a[i] })
            i += 1
            j += 1
        } else if (shared[(i + 1) * cols + j] >= shared[i * cols + j + 1]) {
            out.push({ kind: 'removed', text: a[i] })
            i += 1
        } else {
            out.push({ kind: 'added', text: b[j] })
            j += 1
        }
    }
    for (; i < a.length; i += 1) out.push({ kind: 'removed', text: a[i] })
    for (; j < b.length; j += 1) out.push({ kind: 'added', text: b[j] })
    return out
}

/**
 * The rows of a diff, with the unchanged lines that are more than `context` lines from any change
 * folded. Each sequence of such lines is one row, which gives its start and its number of lines. A
 * sequence in `opened`, by its start, shows in full. A sequence of one line also shows, because its row
 * would take the same space.
 */
export function foldDiff(lines: readonly DiffLine[], context = 3, opened: ReadonlySet<number> = new Set()): DiffRow[] {
    const reach = Math.max(0, context)
    const near = Array.from({ length: lines.length }, () => false)
    let last = -Infinity
    for (let at = 0; at < lines.length; at += 1) {
        if (lines[at].kind !== 'same') last = at
        near[at] = at - last <= reach
    }
    let next = Infinity
    for (let at = lines.length - 1; at >= 0; at -= 1) {
        if (lines[at].kind !== 'same') next = at
        near[at] = near[at] || next - at <= reach
    }
    const rows: DiffRow[] = []
    let index = 0
    while (index < lines.length) {
        if (near[index]) {
            rows.push({ kind: 'line', line: lines[index], index })
            index += 1
            continue
        }
        let end = index
        while (end < lines.length && !near[end]) end += 1
        const count = end - index
        if (count > 1 && !opened.has(index)) rows.push({ kind: 'fold', start: index, count })
        else for (let at = index; at < end; at += 1) rows.push({ kind: 'line', line: lines[at], index: at })
        index = end
    }
    return rows
}

export const DIFF_VIEW_WORDS: DiffViewWords = {
    unchanged: 'No changes',
    folded: (count) => (count === 1 ? '1 unchanged line' : `${count.toLocaleString('en')} unchanged lines`),
}

/** Where a catalog holds a diff view's words, and the arguments its phrases name. */
export const DIFF_VIEW_PART: WordsPart<DiffViewWords> = { id: 'diffView', words: DIFF_VIEW_WORDS, args: { folded: 'count' } }

/** A diff view's phrases as ICU messages in English, for the catalog. */
export const DIFF_VIEW_MESSAGES: WordMessages<DiffViewWords> = {
    folded: '{count, plural, one {# unchanged line} other {# unchanged lines}}',
}
