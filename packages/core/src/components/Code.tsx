'use client'

import type { ReactNode } from 'react'

import { useHighlightedCode } from '../hooks/use-highlighted-code'
import { hasLanguage } from '../lib/highlighter'
import {
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    type CodeBlockWords,
} from './ui/code-block'

export interface CodeProps {
    value: string
    language?: string
    title?: ReactNode
    lineNumbers?: boolean
    startLine?: number
    /** The line numbers, counted from `startLine`, that have a light ground. */
    highlight?: readonly number[]
    wrap?: boolean
    size?: 'md' | 'sm'
    variant?: 'default' | 'destructive'
    className?: string
    /** The app's own buttons beside the copy button, such as a `WindowedPaneButton` (with `button="none"` on its pane). */
    actions?: ReactNode
    /**
     * Adds a head row above the code, also without a title. The row holds the copy button and
     * `actions`, so that they do not float on top of the first lines. It is always on with a title.
     */
    header?: boolean
    /** The words of the copy button. */
    words?: Partial<CodeBlockWords>
}

/**
 * A block of code with highlighting for its language and a copy button. An optional title (a file
 * name, a step) is at its head. `highlight` marks lines by number, and `lineNumbers` counts them
 * from `startLine`. For code that still streams, each line gets its highlighting when it is
 * complete.
 *
 * `actions` puts the app's own buttons beside the copy button, such as the expand button of a pane.
 * When there is no title, `header` gives the buttons a separate row above the code, so that they
 * never cover its first lines.
 */
export function Code({
    value,
    language = 'text',
    title,
    lineNumbers = false,
    startLine = 1,
    highlight = [],
    wrap = false,
    size = 'md',
    variant = 'default',
    className,
    actions,
    header = title !== undefined,
    words,
    // The `data-` attributes that an element may always have: Markdown gives a fence its lines this way.
    ...data
}: CodeProps) {
    const lines = useHighlightedCode(value, language)
    const marked = new Set(highlight)
    return (
        <CodeBlock {...data} size={size} variant={variant} className={className} data-plain={hasLanguage(language) ? undefined : ''}>
            {header ? (
                <CodeBlockHeader>
                    {title !== undefined && <CodeBlockTitle>{title}</CodeBlockTitle>}
                    <CodeBlockActions>
                        {actions}
                        <CodeBlockCopyButton value={value} words={words} />
                    </CodeBlockActions>
                </CodeBlockHeader>
            ) : (
                <CodeBlockActions>
                    {actions}
                    <CodeBlockCopyButton value={value} words={words} />
                </CodeBlockActions>
            )}
            <CodeBlockContent wrap={wrap} lineNumbers={lineNumbers} startLine={startLine}>
                {lines.map((line, index) => (
                    <CodeBlockLine key={index} variant={marked.has(startLine + index) ? 'highlighted' : 'default'}>
                        {line}
                    </CodeBlockLine>
                ))}
            </CodeBlockContent>
        </CodeBlock>
    )
}
