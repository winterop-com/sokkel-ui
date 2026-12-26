'use client'

import { useRef, useState, type ReactNode } from 'react'

import { usePanelSize } from '../hooks/use-panel-size'
import { cn } from '../lib/cn'
import { GroupLabel } from './GroupLabel'
import { ResizeHandle } from './ResizeHandle'
import { useWords } from '../lib/words'
import { SUB_NAV_PART } from './SubNav.shared'

export { SUB_NAV_PART, SUB_NAV_WORDS } from './SubNav.shared'

const SHOWN = {
    always: 'flex',
    md: 'hidden md:flex',
    lg: 'hidden lg:flex',
    xl: 'hidden xl:flex',
} as const

/**
 * The words of a sub navigation column. They are the name of its edge (`resize`, or `show` while it
 * is folded), and the announcements when the edge folds and opens it.
 */
export interface SubNavWords {
    resize: string
    show: string
    folded: string
    unfolded: string
}

export interface SubNavProps {
    /** A group label above the content, such as "Folders". */
    title?: string
    /** A search field at the top, beside `actions`. */
    search?: ReactNode
    /** Controls at the end of the top line, such as a button that adds a page. */
    actions?: ReactNode
    children: ReactNode
    /** The name of the column for a screen reader, when it has no `title`. */
    label?: string
    /** The breakpoint from which the column shows. */
    from?: keyof typeof SHOWN
    /** The width in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether a person can drag the right edge to resize the column. */
    resizable?: boolean
    minSize?: number
    maxSize?: number
    /** The width in pixels at the start. A double click on the edge returns to it. */
    defaultSize?: number
    /**
     * Whether the column shows or is folded, when the app controls it with `onOpenChange`. The
     * app's own toggle (a button in a ribbon or in the top bar) can then open it again. A folded
     * column moves to a width of zero, keeps the state of its content, and opens again at its last
     * width.
     */
    open?: boolean
    /** Whether the column shows at the start, when it controls `open` itself. */
    defaultOpen?: boolean
    /**
     * Called when a person folds the column by its edge or opens it from its folded edge. With it,
     * the edge can fold the column. A drag far below `minSize` (a width under the pointer of less
     * than half of it) fades the column, and a release then folds it. At the minimum width, the
     * left arrow key on the edge also folds it.
     */
    onOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<SubNavWords>
}

/**
 * The second column beside the rail, with the content of the app's section. Examples are a tree of
 * folders, the pages of a section, or a month in which to select a day. It has the background of
 * the rail and a strong line at its right. At its top are `title` (a group label) or `search`, with
 * `actions` beside them, and its content scrolls under them.
 *
 * Below the `from` breakpoint it does not show, and the page must have another way to the same
 * places. A drag on its right edge resizes it, and a double click on the edge resets it. By
 * default, it keeps its own width, and starts at `defaultSize`. The app can control the width with
 * `size` and `onSizeChange`, and `resizable={false}` makes it fixed.
 *
 * With `onOpenChange`, it can fold as the sidebar of an editor does. It fades in a drag far below
 * its minimum (a width under the pointer of less than half of `minSize`). A release there folds it,
 * and it keeps the width from before the drag. At the minimum width, the left arrow key on its edge
 * also folds it.
 *
 * While it is folded, its edge stays a tab stop in its place, and Enter, Space or the right arrow
 * key opens the column again. The pointer goes through the edge to the content under it, so for the
 * pointer, the app's toggle opens the column. A screen reader announces when the edge folds or
 * opens the column. With `open`, the app controls whether it shows. `defaultOpen` can start it
 * folded.
 */
export function SubNav({
    title,
    search,
    actions,
    children,
    label,
    from = 'lg',
    size,
    onSizeChange,
    resizable = true,
    minSize = 192,
    maxSize = 400,
    defaultSize = 240,
    open,
    defaultOpen = true,
    onOpenChange,
    className,
    words: given,
}: SubNavProps) {
    const words = useWords(SUB_NAV_PART, given)
    const column = useRef<HTMLDivElement>(null)
    const held = usePanelSize({ size, onSizeChange, rest: defaultSize, fallback: 240, min: minSize, max: maxSize })
    const [ownOpen, setOwnOpen] = useState(defaultOpen)
    const shown = open ?? ownOpen
    // What the edge last did, said once; the count makes a repeat a change the live region hears.
    const [said, setSaid] = useState({ text: '', count: 0 })
    const folds = onOpenChange !== undefined
    const setShown = (next: boolean) => {
        if (open === undefined) setOwnOpen(next)
        onOpenChange?.(next)
        setSaid((before) => ({ text: next ? words.unfolded : words.folded, count: before.count + 1 }))
    }
    const top = title !== undefined || search !== undefined || actions !== undefined
    return (
        <div className={cn('min-h-0 shrink-0', SHOWN[from])}>
            {/* The box eases its width as the column folds; the column keeps its own inside it, so its content does not reflow. */}
            <div
                ref={column}
                data-sub-nav=""
                inert={!shown}
                style={{ width: shown ? held.style : 0 }}
                className="group/sub-nav flex min-h-0 overflow-hidden transition-[width] duration-base"
            >
                <aside
                    aria-label={label ?? title}
                    style={{ minWidth: held.style }}
                    className={cn(
                        'flex min-h-0 w-full flex-col gap-3 overflow-y-auto border-r border-border-strong bg-sidebar px-2 py-3 text-sidebar-foreground transition-opacity duration-base group-data-folding/sub-nav:opacity-40',
                        className,
                    )}
                >
                    {top && (
                        <div className="flex shrink-0 items-center gap-1 px-1">
                            {title !== undefined && (
                                <GroupLabel as="h2" className="min-w-0 flex-1 truncate px-1">
                                    {title}
                                </GroupLabel>
                            )}
                            {search !== undefined && <div className="min-w-0 flex-1">{search}</div>}
                            {actions !== undefined && <div className="flex shrink-0 items-center gap-0.5">{actions}</div>}
                        </div>
                    )}
                    {children}
                </aside>
            </div>
            {resizable && held.changeable && (shown || folds) && (
                // One handle through the fold, so the keyboard's focus stays on it.
                <ResizeHandle
                    target={column}
                    size={held.size}
                    onSize={held.set}
                    onReset={held.reset}
                    min={minSize}
                    max={maxSize}
                    label={shown ? words.resize : words.show}
                    onFold={folds && shown ? () => setShown(false) : undefined}
                    onExpand={shown ? undefined : () => setShown(true)}
                    className={shown ? undefined : 'pointer-events-none'}
                />
            )}
            {folds && (
                <span aria-live="polite" className="sr-only">
                    {said.count % 2 === 0 ? said.text : `${said.text}\u00a0`}
                </span>
            )}
        </div>
    )
}
