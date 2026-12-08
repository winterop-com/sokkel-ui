import type { WordMessages, WordsPart } from '../lib/words'
import type { LogLevel, LogLine, LogViewWords } from './LogView'

export const LOG_VIEW_WORDS: LogViewWords = {
    empty: 'Nothing logged yet.',
    jump: 'Jump to newest',
    clear: 'Clear',
    collapse: 'Collapse',
    filter: 'Filter',
    noMatch: 'No lines match.',
    levels: 'Levels',
    level: { debug: 'Debug', info: 'Info', warning: 'Warnings', error: 'Errors' },
    repeated: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'time' : 'times'}`,
}

/** Where a catalog holds a log view's words, and the arguments its phrases name. */
export const LOG_VIEW_PART: WordsPart<LogViewWords> = { id: 'logView', words: LOG_VIEW_WORDS, args: { repeated: 'count' } }

/** A log view's phrases as ICU messages in English, for the catalog. */
export const LOG_VIEW_MESSAGES: WordMessages<LogViewWords> = {
    repeated: '{count, plural, one {# time} other {# times}}',
}

/** Every level, in the order the log's level toggles stand. */
export const LOG_LEVELS: readonly LogLevel[] = ['debug', 'info', 'warning', 'error']

/** A line as the log draws it: the line, its place among all lines counted from 0, and how many times it was written in a row of repeats folded into it. */
export interface ShownLogLine {
    line: LogLine
    index: number
    count: number
}

/** What picks the lines a log shows: the levels shown, a query, whether it hides lines that miss it, and whether repeats fold. */
export interface LogLineFilter {
    levels?: readonly LogLevel[]
    query?: string
    filter?: boolean
    collapse?: boolean
}

/** Whether a line is a repeat of another: the same level, source, item and text. */
function sameLine(a: LogLine, b: LogLine): boolean {
    return a.level === b.level && a.source === b.source && a.item === b.item && a.text === b.text
}

/**
 * The lines a log shows. A line whose level is not in `levels` is left out (a line with no level
 * always shows); with `filter`, so is one whose text misses `query`, case aside. With `collapse`,
 * every later repeat of a line (its level, source, item and text) folds into its first, which counts
 * them; a repeat is folded before the levels and the query pick, so a count is the whole log's.
 */
export function shownLines(
    lines: readonly LogLine[],
    { levels, query = '', filter = false, collapse = false }: LogLineFilter = {},
): ShownLogLine[] {
    let shown: ShownLogLine[] = lines.map((line, index) => ({ line, index, count: 1 }))
    if (collapse) {
        const folded: ShownLogLine[] = []
        for (const entry of shown) {
            const first = folded.find((each) => sameLine(each.line, entry.line))
            if (first === undefined) folded.push({ ...entry })
            else first.count += 1
        }
        shown = folded
    }
    const needle = query.trim().toLowerCase()
    return shown.filter(
        ({ line }) =>
            (levels === undefined || line.level === undefined || levels.includes(line.level)) &&
            (!filter || needle === '' || line.text.toLowerCase().includes(needle)),
    )
}

/** How many lines a log holds at each level. */
export function levelCounts(lines: readonly LogLine[]): Record<LogLevel, number> {
    const counts: Record<LogLevel, number> = { debug: 0, info: 0, warning: 0, error: 0 }
    for (const line of lines) if (line.level !== undefined) counts[line.level] += 1
    return counts
}
