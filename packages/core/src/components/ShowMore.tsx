'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { SHOW_MORE_PART } from './ShowMore.shared'

export { SHOW_MORE_PART, SHOW_MORE_WORDS } from './ShowMore.shared'

export interface ShowMoreWords {
    more: string
    less: string
}

export interface ShowMoreProps {
    /** The number of lines that show while the text is folded. */
    lines?: number
    head?: ReactNode
    actions?: ReactNode
    variant?: 'plain' | 'well'
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    children: ReactNode
    className?: string
    words?: Partial<ShowMoreWords>
}

/**
 * A block of text that shows only a few lines until the reader opens it. Show more under it shows
 * the remaining text, and Show less folds it again. Use it for a description, a prompt or a long
 * note. The control shows only when the text is longer than its lines. The block checks this again
 * when its width changes.
 *
 * `head` is a line above the text, such as a number of views and an age, or the settings of a
 * prompt. `actions` are at the right end of the block, such as an edit button. `variant="well"`
 * puts the block on the muted background in a round box, such as for the description under a video.
 * The block keeps its open state, unless the app controls it with `open` and `onOpenChange`.
 */
export function ShowMore({
    lines = 2,
    head,
    actions,
    variant = 'plain',
    open: openValue,
    defaultOpen = false,
    onOpenChange,
    children,
    className,
    words: given,
}: ShowMoreProps) {
    const words = useWords(SHOW_MORE_PART, given)
    const [own, setOwn] = useState(defaultOpen)
    const open = openValue ?? own
    const [overflows, setOverflows] = useState(false)
    const text = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        const node = text.current
        if (node === null || open) return
        const measure = () => setOverflows(node.scrollHeight > node.clientHeight + 1)
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(node)
        return () => observer.disconnect()
    }, [open, lines, children])

    const toggle = () => {
        if (openValue === undefined) setOwn(!open)
        onOpenChange?.(!open)
    }

    return (
        <div
            data-slot="show-more"
            className={cn('flex min-w-0 items-start gap-3 text-sm', variant === 'well' && 'rounded-surface bg-muted p-3', className)}
        >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                {head !== undefined && <div className="min-w-0">{head}</div>}
                <div
                    ref={text}
                    className={cn('leading-relaxed text-pretty wrap-break-word', !open && 'line-clamp-(--show-more-lines)')}
                    style={{ '--show-more-lines': lines } as CSSProperties}
                >
                    {children}
                </div>
                {(open || overflows) && (
                    <button
                        type="button"
                        aria-expanded={open}
                        onClick={toggle}
                        className="self-start rounded-mini text-sm font-medium outline-none hover:underline hover:underline-offset-2 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                    >
                        {open ? words.less : words.more}
                    </button>
                )}
            </div>
            {actions !== undefined && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
        </div>
    )
}
