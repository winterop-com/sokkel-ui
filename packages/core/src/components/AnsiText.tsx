'use client'

import { useMemo, type CSSProperties } from 'react'

import { ansiCss, parseAnsi, type AnsiStyle } from '../lib/ansi'
import { cn } from '../lib/cn'

export interface AnsiTextProps {
    text: string
    /** A block of mono output, not a run of text inside a sentence. */
    block?: boolean
    /** Wraps the long lines of a block. Without it, the block scrolls sideways. */
    wrap?: boolean
    start?: AnsiStyle
    className?: string
}

/**
 * Text output with ANSI color escapes, drawn as spans. The sixteen colors use the kind and status
 * inks of the theme. The 256-color palette and 24-bit colors stay as they are. Bold, dim, italic,
 * underline and strike-through also work. The component drops escapes that are not colors, such as
 * a cursor move or a line clear.
 *
 * Inline, it takes the look of the text around it. With `block`, it is a separate block in mono
 * that keeps its spaces and lines. Long lines wrap if `wrap` is set, and scroll sideways if not.
 *
 * `start` is the style at the start of the text, for output that arrives in pieces. `parseAnsi`
 * returns the style at the end of a piece. It also returns, as `rest`, an escape that the end of
 * the piece cuts off. Put `rest` before the next piece.
 */
export function AnsiText({ text, block = false, wrap = false, start, className }: AnsiTextProps) {
    const segments = useMemo(() => parseAnsi(text, start).segments, [text, start])
    const spans = segments.map((segment, index) =>
        Object.keys(segment.style).length === 0 ? (
            <span key={index}>{segment.text}</span>
        ) : (
            <span key={index} style={ansiCss(segment.style) as CSSProperties}>
                {segment.text}
            </span>
        ),
    )
    if (!block) {
        return (
            <span data-slot="ansi-text" className={cn('whitespace-pre-wrap', className)}>
                {spans}
            </span>
        )
    }
    return (
        <pre
            data-slot="ansi-text"
            className={cn(
                'min-w-0 overflow-x-auto font-mono text-sm leading-code text-foreground',
                wrap ? '[overflow-wrap:anywhere] whitespace-pre-wrap' : 'whitespace-pre',
                className,
            )}
        >
            {spans}
        </pre>
    )
}
