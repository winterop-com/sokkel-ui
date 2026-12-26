'use client'

import { Maximize2, X } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { enterFullscreen, exitFullscreen } from '../lib/fullscreen.shared'
import { IconButton } from './IconButton'
import { Surface } from './Section'
import { SplitPane } from './SplitPane'
import { Dialog, DialogContent, DialogTitle } from './ui/dialog'
import { useWords } from '../lib/words'
import { WINDOWED_PANE_PART } from './WindowedPane.shared'

export { WINDOWED_PANE_PART, WINDOWED_PANE_WORDS } from './WindowedPane.shared'

export interface WindowedPaneWords {
    /** The label of the expand button. */
    expand: string
    /** The label of the window's close button. */
    close: string
    /** The text in the pane while its content is in the window. */
    away: string
}

interface Windowed {
    /** Whether the content is in the window now. */
    windowed: boolean
    setOpen: (open: boolean) => void
    words: WindowedPaneWords
}

const WindowedContext = createContext<Windowed | null>(null)

/** Tells whether the content around it is in the window of a `WindowedPane`, and gives the functions that open and close the window. */
export function useWindowedPane(): Windowed | null {
    return useContext(WindowedContext)
}

export interface WindowedPaneButtonProps {
    /** The size of the `IconButton`. `sm` matches the tools in the head of a `Section`, which use the default of `IconButton`. */
    size?: 'xs' | 'sm' | 'md'
    className?: string
}

/**
 * The expand button of the `WindowedPane` around it, for a pane that puts it in its own toolbar (with
 * `button="none"` on the pane). It shows nothing outside a pane or inside the window.
 */
export function WindowedPaneButton({ size = 'xs', className }: WindowedPaneButtonProps) {
    const pane = useWindowedPane()
    if (pane === null || pane.windowed) return null
    return (
        <IconButton label={pane.words.expand} size={size} onClick={() => pane.setOpen(true)} className={className}>
            <Maximize2 />
        </IconButton>
    )
}

/** Where the content of a `WindowedPane` shows: in the pane in its place, or in the window. */
export type WindowedPaneWhere = 'pane' | 'window'

export interface WindowedPaneProps {
    /** The title of the window, and the name of the content of the pane. */
    title: ReactNode
    /** The content, or a function of its place, for content that is different in the pane and in the window. */
    children: ReactNode | ((where: WindowedPaneWhere) => ReactNode)
    /**
     * A part beside the content, only in the window, such as a reference beside an editor. The user
     * can resize the two parts of the window. When the window is narrow, this part is under the
     * content.
     */
    aside?: ReactNode
    /**
     * The pane keeps its content while the window is open, and the window shows a separate copy. Two
     * editors with the same `SharedDocument` then show each edit in both places at once. By default,
     * the content moves into the window and back.
     */
    keepPane?: boolean
    /** `inset` gives the pane the inset background of the page with a thin edge, as the `inset` tone of `Surface` does. */
    frame?: 'none' | 'inset'
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    /**
     * The expand button. `corner` puts it over the top right corner of the pane. `sticky` also keeps
     * it at the top of the visible part while a long pane scrolls. With `none`, the content shows it.
     */
    button?: 'corner' | 'sticky' | 'none'
    /**
     * The window also uses the full screen. The page goes to full screen through `lib/fullscreen`
     * when the window opens, and leaves it when the window closes. This is the full screen of the
     * browser, or that of a desktop shell after the app gives it.
     */
    fullscreen?: boolean
    className?: string
    words?: Partial<WindowedPaneWords>
}

/**
 * A pane that can show the same content in a window that is almost as large as the screen. An expand
 * button is at its top right corner. It shows while the pointer is over the pane, and always on
 * touch. It opens a window with a margin on all sides, a title and a close button.
 *
 * Escape also closes the window. When the window opens, the focus goes to its content and not to the
 * close button. Thus one Escape closes it for every way to open it.
 *
 * While the content is in the window, the pane keeps its height and shows a text in its place. The
 * content returns when the window closes. The content is in only one of the two places at a time, so
 * that it fills its space. With `keepPane`, it shows in both: the pane keeps its own, and the window
 * shows a copy. `aside` puts a part beside the content, only in the window.
 *
 * With `button="none"`, the content puts `WindowedPaneButton` in its own toolbar, and
 * `useWindowedPane` tells it whether it is in the window. The pane keeps the open state itself,
 * unless the app controls it with `open` and `onOpenChange`. `fullscreen` puts the page in full
 * screen while the window is open, so that the window fills the screen except for its margin.
 * `button="sticky"` keeps the corner button in reach in a long pane, and `frame="inset"` gives the
 * pane the inset look.
 */
export function WindowedPane({
    title,
    children,
    aside,
    keepPane = false,
    frame = 'none',
    open: heldOpen,
    defaultOpen = false,
    onOpenChange,
    button = 'corner',
    fullscreen = false,
    className,
    words: given,
}: WindowedPaneProps) {
    const words = useWords(WINDOWED_PANE_PART, given)
    const [ownOpen, setOwnOpen] = useState(defaultOpen)
    const open = heldOpen ?? ownOpen
    // The whole page takes the screen, so whatever the window's content opens over it still shows.
    useEffect(() => {
        if (!open || !fullscreen) return
        const page = document.documentElement
        enterFullscreen(page)
        return () => exitFullscreen(page)
    }, [open, fullscreen])
    const place = useRef<HTMLDivElement>(null)
    const body = useRef<HTMLDivElement>(null)
    const [height, setHeight] = useState<number | undefined>(undefined)
    const setOpen = (next: boolean) => {
        if (next && place.current !== null) {
            // The content's own height, inside whatever padding the pane was given.
            const style = getComputedStyle(place.current)
            setHeight(place.current.clientHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom))
        }
        if (heldOpen === undefined) setOwnOpen(next)
        onOpenChange?.(next)
    }
    const content = (where: WindowedPaneWhere) => (typeof children === 'function' ? children(where) : children)
    const inPane = !open || keepPane ? content('pane') : null
    const corner = (
        <span className="pointer-events-auto absolute top-2 right-2 z-10 rounded-md bg-background opacity-0 ring-1 ring-foreground/10 transition-opacity group-focus-within/windowed:opacity-100 group-hover/windowed:opacity-100 pointer-coarse:opacity-100">
            <WindowedPaneButton />
        </span>
    )
    const windowBody = (
        <div ref={body} tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-auto p-4 outline-none">
            {open && content('window')}
        </div>
    )
    return (
        <>
            <WindowedContext.Provider value={{ windowed: false, setOpen, words }}>
                <div ref={place} data-slot="windowed-pane" className={cn('group/windowed relative min-h-0 min-w-0', className)}>
                    {/* A row of no height that sticks to the top of what scrolls the pane, the button hanging from it. */}
                    {button === 'sticky' && (!open || keepPane) && (
                        <div data-slot="windowed-pane-sticky" className="pointer-events-none sticky top-0 z-10 h-0">
                            {corner}
                        </div>
                    )}
                    {inPane === null ? (
                        <div
                            className="flex h-full min-h-24 items-center justify-center rounded-surface border border-dashed border-border px-4 text-center text-sm text-muted-foreground"
                            style={height === undefined ? undefined : { height }}
                        >
                            {words.away}
                        </div>
                    ) : frame === 'inset' ? (
                        <Surface tone="inset" className="h-full min-h-0 min-w-0">
                            {inPane}
                        </Surface>
                    ) : (
                        inPane
                    )}
                    {button === 'corner' && (!open || keepPane) && corner}
                </div>
            </WindowedContext.Provider>
            <Dialog open={open} onOpenChange={setOpen}>
                {/* The window opens on its content, not its close button, whose tooltip would take the first Escape. */}
                <DialogContent
                    showCloseButton={false}
                    initialFocus={body}
                    className="inset-3 flex w-auto max-w-none translate-x-0 translate-y-0 flex-col gap-0 p-0 sm:inset-6 md:max-w-none"
                >
                    <div className="flex min-h-(--density-panel-head) shrink-0 items-center gap-2 border-b border-border px-(--density-panel-pad)">
                        <DialogTitle className="min-w-0 flex-1 truncate text-section-title">{title}</DialogTitle>
                        <IconButton label={words.close} size="sm" onClick={() => setOpen(false)}>
                            <X />
                        </IconButton>
                    </div>
                    <WindowedContext.Provider value={{ windowed: true, setOpen, words }}>
                        {aside === undefined ? (
                            windowBody
                        ) : (
                            <SplitPane
                                defaultShare={0.7}
                                narrowBelow={720}
                                className="overflow-hidden rounded-b-[inherit]"
                                first={windowBody}
                                second={
                                    <aside data-slot="windowed-pane-aside" className="min-h-0 bg-panel-ground p-(--density-panel-pad)">
                                        {aside}
                                    </aside>
                                }
                            />
                        )}
                    </WindowedContext.Provider>
                </DialogContent>
            </Dialog>
        </>
    )
}
