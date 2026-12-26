import { cn } from '../lib/cn'

/** A span of a text by its character offsets, from `start` to `end`. The character at `end` is not included. */
export interface HighlightRange {
    start: number
    end: number
}

/** A piece of a text, with or without a mark. */
export interface HighlightPart {
    text: string
    marked: boolean
}

/**
 * Cuts a text into pieces at the ranges, each piece with or without a mark. The ranges can be in
 * any order. The function limits them to the text, removes empty ones, and joins ranges that
 * overlap or touch.
 */
export function highlightParts(text: string, ranges: readonly HighlightRange[]): HighlightPart[] {
    const held = ranges
        .map((range) => ({
            start: Math.max(0, Math.min(text.length, Math.floor(range.start))),
            end: Math.max(0, Math.min(text.length, Math.floor(range.end))),
        }))
        .filter((range) => range.end > range.start)
        .sort((a, b) => a.start - b.start)
    const joined: HighlightRange[] = []
    for (const range of held) {
        const last = joined.at(-1)
        if (last !== undefined && range.start <= last.end) last.end = Math.max(last.end, range.end)
        else joined.push({ ...range })
    }
    const parts: HighlightPart[] = []
    let from = 0
    for (const range of joined) {
        if (range.start > from) parts.push({ text: text.slice(from, range.start), marked: false })
        parts.push({ text: text.slice(range.start, range.end), marked: true })
        from = range.end
    }
    if (from < text.length) parts.push({ text: text.slice(from), marked: false })
    return parts
}

/** How the marks look: the accent's tint under the accent's ink, or the terminal's accent on the terminal's background. */
export type HighlightTone = 'accent' | 'terminal'

const MARK: Record<HighlightTone, string> = {
    accent: 'bg-primary/15 text-primary-ink',
    terminal: 'bg-terminal-accent/30 text-terminal-foreground',
}

/** The classes of a mark in a tone, for a part that marks words itself, such as `Markdown`'s `highlight`. */
export function highlightMark(tone: HighlightTone = 'accent'): string {
    return cn('rounded-mini box-decoration-clone', MARK[tone])
}

export interface HighlightProps {
    text: string
    /** The start of the single marked span, together with `end`. */
    start?: number
    /** The end of the single marked span. The character at `end` is not included. */
    end?: number
    /** More marked spans, beside the one from `start` and `end`. */
    ranges?: readonly HighlightRange[]
    tone?: HighlightTone
    className?: string
}

/**
 * A text with marked spans, such as the words that a search matched or the phrase that a model
 * picked out. Give one span as `start` and `end`, or more than one as `ranges`. All of them are
 * character offsets into the text. The mark is the accent's tint under the accent's ink.
 * `tone="terminal"` marks a text on the terminal background, such as a log.
 */
export function Highlight({ text, start, end, ranges = [], tone = 'accent', className }: HighlightProps) {
    const all = start !== undefined && end !== undefined ? [{ start, end }, ...ranges] : ranges
    return (
        <span className={className}>
            {highlightParts(text, all).map((part, index) =>
                part.marked ? (
                    <mark key={index} className={highlightMark(tone)}>
                        {part.text}
                    </mark>
                ) : (
                    part.text
                ),
            )}
        </span>
    )
}
