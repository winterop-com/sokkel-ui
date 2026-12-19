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
 * The words a sub navigation column says: its edge's name (`resize`, and `show` while it is
 * folded), and what is said as the edge folds it and opens it again.
 */
export interface SubNavWords {
    resize: string
    show: string
    folded: string
    unfolded: string
}

export interface SubNavProps {
    /** A group label over the content, such as "Folders". */
    title?: string
    /** A search field at the top, beside `actions`. */
    search?: ReactNode
    /** Controls at the end of the top line, such as a button that adds a page. */
    actions?: ReactNode
    children: ReactNode
    /** The column's name for a screen reader, when it has no `title`. */
    label?: string
    /** The breakpoint the column shows from. */
    from?: keyof typeof SHOWN
    /** The width in pixels, held from outside with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether the right edge drags to resize the column. */
    resizable?: boolean
    minSize?: number
    maxSize?: number
    /** The width in pixels the column starts at and a double click on the edge returns to. */
    defaultSize?: number
    /**
     * Whether the column is shown or folded away, held from outside with `onOpenChange`, so the
     * app's toggle (a ribbon's press, a button in the top bar) brings it back. Folded, it eases to
     * no width, keeps its content as it was, and opens again at its last width.
     */
    open?: boolean
    /** Whether the column starts shown, when it holds `open` itself. */
    defaultOpen?: boolean
    /**
     * Hears the column folded by its edge or opened from its folded edge. Given, the edge folds the
     * column: a drag well past `minSize` (the width under the pointer below half of it) fades the
     * column and a release folds it, and the left arrow on the edge at the narrowest folds it too.
     */
    onOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<SubNavWords>
}

/**
 * The second column beside the rail: what the app's section holds, such as a tree of folders, a
 * section's pages or a month to pick a day from. It sits on the rail's ground with a strong rule
 * at its right, holds `title` (a group label) or `search` at its top with `actions` beside them,
 * and scrolls its content under them.
 *
 * Below the `from` breakpoint it is not drawn, and the page reaches the same places another way.
 * Its right edge drags to resize it, and a double click on the edge puts it back. Left to itself
 * it holds its own width from `defaultSize`; `size` with `onSizeChange` holds it from outside, and
 * `resizable={false}` keeps it fixed.
 *
 * With `onOpenChange` it folds away as an editor's sidebar does: dragged well past its narrowest
 * (the width under the pointer below half of `minSize`) it fades, and released there it folds,
 * keeping the width it had before the drag; at the narrowest, the left arrow on its edge folds it
 * too. Folded, its edge stays a keyboard stop at its place, whose Enter, Space or right arrow open
 * it again, and the pointer passes through to whatever lies under it, the app's toggle being the
 * pointer's way back. A fold or an opening through the edge is said to a screen reader. `open`
 * holds whether it is shown from outside; `defaultOpen` starts it folded.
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
