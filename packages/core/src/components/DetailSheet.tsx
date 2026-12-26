'use client'

import { XIcon } from 'lucide-react'
import { useRef, type ReactNode } from 'react'

import { usePanelSize } from '../hooks/use-panel-size'
import { cn } from '../lib/cn'
import { IconButton } from './IconButton'
import { ResizeHandle } from './ResizeHandle'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './ui/sheet'
import { useWords } from '../lib/words'
import { DETAIL_SHEET_PART } from './DetailSheet.shared'

export { DETAIL_SHEET_PART, DETAIL_SHEET_WORDS } from './DetailSheet.shared'

/** The words of a detail sheet. */
export interface DetailSheetWords {
    close: string
    resize: string
}

/** The share of the window a sheet may be dragged to when no `maxSize` is given. */
const MOST = 0.92

export interface DetailSheetProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: ReactNode
    /** The code of the thing, above the title in the code face. */
    code?: string
    /** A sentence below the title. */
    description?: ReactNode
    /** The chips of the thing, on a line below the title: its kind, its state, its id. */
    chips?: ReactNode
    /** Actions after the chips on the same line, such as one that opens the full page. */
    actions?: ReactNode
    /** The actions that stay at the foot of the sheet. */
    foot?: ReactNode
    /** The width in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether the user can drag the left edge to resize the sheet. */
    resizable?: boolean
    minSize?: number
    /** The maximum width of the sheet from a drag. The default is most of the window. */
    maxSize?: number
    /** The width of the sheet when it opens, and after a double click on the edge. */
    defaultSize?: number
    className?: string
    children: ReactNode
    words?: Partial<DetailSheetWords>
}

/**
 * The detail of one thing in a sheet from the right. The user can read a row of a list and stay in
 * the list. The head shows the code of the thing above its title, and a sentence below it. One line
 * has its chips and then its actions (open the full page, the request behind it). The body scrolls
 * below the head. An optional foot for the main actions stays at the bottom.
 *
 * Use the same parts in the body as on the thing's own page, so that the sheet and the page look
 * the same. The body takes the focus when the sheet opens. Thus the keys scroll it, and Tab goes to
 * the actions next.
 *
 * The user drags the left edge to resize the sheet, from `minSize` to most of the window. A double
 * click on the edge restores the width. By default, the sheet controls its own width while it stays
 * mounted, and opens at `defaultSize`. With `size` and `onSizeChange`, the app controls the width,
 * for example with `useStored`. `resizable={false}` keeps the width fixed.
 *
 * The sheet is never wider than the window. On a phone it takes the full width and has no edge to
 * drag.
 */
export function DetailSheet({
    open,
    onOpenChange,
    title,
    code,
    description,
    chips,
    actions,
    foot,
    size,
    onSizeChange,
    resizable = true,
    minSize = 384,
    maxSize,
    defaultSize = 896,
    className,
    children,
    words: given,
}: DetailSheetProps) {
    const words = useWords(DETAIL_SHEET_PART, given)
    const lined = chips !== undefined || actions !== undefined
    const body = useRef<HTMLDivElement>(null)
    const sheet = useRef<HTMLDivElement>(null)
    const widest = maxSize ?? (typeof window === 'undefined' ? defaultSize : Math.max(minSize, Math.round(window.innerWidth * MOST)))
    const held = usePanelSize({ size, onSizeChange, rest: defaultSize, fallback: defaultSize, min: minSize, max: widest })
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                ref={sheet}
                side="right"
                size="xl"
                flush
                showCloseButton={false}
                initialFocus={body}
                style={{ width: held.style, maxWidth: '100%' }}
                className={className}
            >
                {resizable && held.changeable && (
                    <ResizeHandle
                        target={sheet}
                        size={held.size}
                        onSize={held.set}
                        onReset={held.reset}
                        min={minSize}
                        max={widest}
                        grows={-1}
                        label={words.resize}
                        className="absolute inset-y-0 -left-1 mx-0 max-sm:hidden"
                    />
                )}
                <header className="flex shrink-0 items-start gap-2 border-b border-border px-4 py-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        {code !== undefined && <span className="truncate font-mono text-xs text-muted-foreground">{code}</span>}
                        <SheetTitle className="text-pretty break-words">{title}</SheetTitle>
                        {description !== undefined && <SheetDescription>{description}</SheetDescription>}
                        {lined && (
                            <div className={cn('flex min-w-0 flex-wrap items-center gap-1.5', description === undefined && 'mt-0.5')}>
                                {chips}
                                {actions}
                            </div>
                        )}
                    </div>
                    <IconButton label={words.close} side="left" onClick={() => onOpenChange(false)}>
                        <XIcon aria-hidden />
                    </IconButton>
                </header>
                <div ref={body} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto p-4 outline-none">
                    <div className="flex min-w-0 flex-col gap-(--density-section-gap)">{children}</div>
                </div>
                {foot !== undefined && (
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-2">{foot}</div>
                )}
            </SheetContent>
        </Sheet>
    )
}
