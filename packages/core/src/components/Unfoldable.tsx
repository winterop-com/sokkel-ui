'use client'

import { ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'

export interface UnfoldableProps {
    heading: ReactNode
    /** Facts at the right end of the row, such as a count. They are not part of the button's name. */
    aside?: ReactNode
    /** A line under the heading while it is closed, such as a short summary of the folded part. */
    summary?: ReactNode
    /** Whether it is open, when the app controls it. Without it, the component keeps the state itself. */
    open?: boolean
    defaultOpen?: boolean
    /** Called with the open state that the reader selects. */
    onOpenChange?: (open: boolean) => void
    forced?: boolean
    /** Lets a long summary wrap onto more lines. By default, it is cut to one line. */
    wrapSummary?: boolean
    className?: string
    /**
     * The content that opens under the heading. Without it, the row is static: it has no chevron
     * and no button, and its heading aligns with the others.
     */
    children?: ReactNode
}

/**
 * A heading that opens the content under it. The full heading row is the control. The chevron
 * turns, the row has `aria-expanded`, and it has a light tint under the pointer, as a row in a
 * menu.
 *
 * The app can control it with `open` and `onOpenChange`. Otherwise `defaultOpen` can start it open.
 * `summary` is a line under the heading while it is closed. A row without children is static: it
 * has no chevron and no button. Its heading is in the same place as that of other rows, so that a
 * list with both types aligns.
 *
 * `forced` keeps it open for any choice of the reader, as a filter does while the user types in it.
 * The row is static during this time, and then returns to the reader's own choice. On a phone, a
 * row that unfolds is tall enough for a finger. `wrapSummary` lets a long summary wrap.
 */
export function Unfoldable({
    heading,
    aside,
    summary,
    open: held,
    defaultOpen = false,
    onOpenChange,
    forced = false,
    wrapSummary = false,
    className,
    children,
}: UnfoldableProps) {
    const [own, setOwn] = useState(defaultOpen)
    const opened = held ?? own
    const unfolds = children !== undefined && children !== null && children !== false
    const open = unfolds && (opened || forced)
    const toggle = () => {
        if (held === undefined) setOwn(!opened)
        onOpenChange?.(!opened)
    }
    const row = '-mx-1 flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left text-sm font-medium'
    return (
        <div data-slot="unfoldable" data-open={open || undefined} className={cn('flex flex-col gap-2', className)}>
            <div data-slot="unfoldable-row" className="flex items-center gap-2">
                {unfolds && !forced ? (
                    <button
                        type="button"
                        aria-expanded={open}
                        onClick={toggle}
                        className={cn(
                            row,
                            'cursor-pointer outline-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring focus-visible:ring-inset max-md:min-h-finger',
                        )}
                    >
                        <ChevronRight
                            className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')}
                            aria-hidden
                        />
                        <span className="min-w-0 truncate">{heading}</span>
                    </button>
                ) : (
                    <div className={row}>
                        {forced && unfolds ? (
                            <ChevronRight className="size-3.5 shrink-0 rotate-90 text-faint" aria-hidden />
                        ) : (
                            <span className="size-3.5 shrink-0" aria-hidden />
                        )}
                        <span className="min-w-0 truncate">{heading}</span>
                    </div>
                )}
                {aside !== undefined && <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">{aside}</div>}
            </div>
            {!open && summary !== undefined && summary !== null && (
                <div
                    data-slot="unfoldable-summary"
                    className={cn('-mt-1.5 pl-5.5 text-xs text-muted-foreground', !wrapSummary && 'truncate')}
                >
                    {summary}
                </div>
            )}
            {open && (
                <div data-slot="unfoldable-content" className="pl-5.5">
                    {children}
                </div>
            )}
        </div>
    )
}
