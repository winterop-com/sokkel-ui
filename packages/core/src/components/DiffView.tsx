'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { UnfoldVerticalIcon } from 'lucide-react'

import { cn } from '../lib/cn'
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockHeader, CodeBlockLine, CodeBlockTitle } from './ui/code-block'
import { useWords } from '../lib/words'
import { DIFF_VIEW_PART, diffLines, foldDiff } from './DiffView.shared'

export { DIFF_VIEW_MESSAGES, DIFF_VIEW_PART, DIFF_VIEW_WORDS, diffLines, foldDiff } from './DiffView.shared'

/** One line of a line diff: kept, added in the new text, or removed from the old one. */
export interface DiffLine {
    kind: 'same' | 'added' | 'removed'
    text: string
}

/** A row of a folded diff. It is a line with its place among the lines, or a sequence of unchanged lines that is folded into one row. */
export type DiffRow = { kind: 'line'; line: DiffLine; index: number } | { kind: 'fold'; start: number; count: number }

export interface DiffViewWords {
    /** The text in the header in place of the counts, when the two texts are the same. */
    unchanged: string
    /** The row for a folded sequence of unchanged lines. A press opens the sequence. */
    folded: (count: number) => string
}

export interface DiffViewProps {
    before: string
    after: string
    title?: string
    size?: 'md' | 'sm'
    /** The number of unchanged lines that show on each side of a change. The others fold. `Infinity` shows every line. */
    context?: number
    /** Content at the end of the header, after the counts: a copy or an open button. */
    actions?: ReactNode
    className?: string
    words?: Partial<DiffViewWords>
}

/**
 * Two versions of a text as one list of lines, with `-` on the removed ones and `+` on the added ones.
 * Examples are a job definition before and after an edit, or a config and the one that it replaces. The
 * header shows the title and the count of each kind, without a count of zero. When nothing changed, it
 * shows the `unchanged` text from the words.
 *
 * With no `title`, as in a window whose own title names the text, the counts and actions have no row of
 * their own. They float at the top end of the block. Unchanged lines that are further than `context`
 * from a change fold into a row, which opens them on a press. Thus a long text opens at its changes.
 */
export function DiffView({ before, after, title, size = 'md', context = 3, actions, className, words: given }: DiffViewProps) {
    const words = useWords(DIFF_VIEW_PART, given)
    const lines = useMemo(() => diffLines(before, after), [before, after])
    const [open, setOpen] = useState<{ of: readonly DiffLine[]; starts: ReadonlySet<number> }>({ of: lines, starts: new Set() })
    const opened = open.of === lines ? open.starts : new Set<number>()
    const rows = foldDiff(lines, context, opened)
    const added = lines.filter((line) => line.kind === 'added').length
    const removed = lines.filter((line) => line.kind === 'removed').length
    const counts = (
        <span className="ml-auto flex gap-2 font-mono text-xs tabular-nums">
            {added > 0 && <span className="text-good">+{added}</span>}
            {removed > 0 && <span className="text-critical">-{removed}</span>}
            {added === 0 && removed === 0 && <span className="font-sans">{words.unchanged}</span>}
        </span>
    )
    return (
        <CodeBlock size={size} className={className} data-plain="">
            {title === undefined ? (
                // With no title, the counts and actions float at the block's top end rather than spend a row.
                <div
                    data-slot="diff-view-counts"
                    className="absolute end-2 top-2 z-10 flex items-center gap-2 rounded-control bg-background/90 py-0.5 ps-2 pe-0.5 text-muted-foreground ring-1 ring-foreground/10 group-data-[size=sm]/code-block:end-1.5 group-data-[size=sm]/code-block:top-1.5"
                >
                    {counts}
                    {actions !== undefined && <span className="flex shrink-0 items-center gap-1">{actions}</span>}
                </div>
            ) : (
                <CodeBlockHeader>
                    <CodeBlockTitle className="font-mono">{title}</CodeBlockTitle>
                    {counts}
                    {actions !== undefined && <CodeBlockActions className="ms-0">{actions}</CodeBlockActions>}
                </CodeBlockHeader>
            )}
            <CodeBlockContent>
                {rows.map((row) =>
                    row.kind === 'fold' ? (
                        <button
                            key={`fold-${row.start}`}
                            type="button"
                            data-slot="diff-view-fold"
                            className="relative -mx-3 block min-h-lh bg-muted/60 pl-7 text-start font-sans text-muted-foreground outline-none select-none group-data-[size=sm]/code-block:-mx-2.5 group-data-[size=sm]/code-block:pl-7 hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground"
                            onClick={() => setOpen({ of: lines, starts: new Set([...opened, row.start]) })}
                        >
                            <UnfoldVerticalIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2" aria-hidden />
                            {words.folded(row.count)}
                        </button>
                    ) : (
                        <CodeBlockLine
                            key={row.index}
                            variant={row.line.kind === 'same' ? 'default' : row.line.kind}
                            className={cn(
                                'pl-7 group-data-[size=sm]/code-block:pl-7 after:start-3',
                                row.line.kind === 'added' && 'bg-good/12 after:text-good',
                                row.line.kind === 'removed' && 'bg-critical/12',
                            )}
                        >
                            {row.line.text}
                        </CodeBlockLine>
                    ),
                )}
            </CodeBlockContent>
        </CodeBlock>
    )
}
