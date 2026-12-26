'use client'

import {
    createContext,
    useCallback,
    useContext,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type ReactNode,
} from 'react'

import { useIsMobile } from '../hooks/use-mobile'
import { cn } from '../lib/cn'
import { readStored, subscribeStored } from '../lib/stored'
import { ResizeHandle } from './ResizeHandle'
import { useWords } from '../lib/words'
import { SPLIT_PANE_PART, clampShare, keepShare, parseShare, shareKey, splitLayout } from './SplitPane.shared'

export { SPLIT_PANE_PART, SPLIT_PANE_WORDS, clampShare, keepShare, keptShare, parseShare, shareKey, splitLayout } from './SplitPane.shared'

/** The words of a split. */
export interface SplitPaneWords {
    /** The name of the edge between the panes, which a person drags to resize them. */
    resize: string
}

/** The layout of the two panes in a split: side by side, or one above the other. */
export type SplitPaneDirection = 'across' | 'down'

/** What a split does when it is narrow: put its panes one above the other, or show only one of them. */
export type SplitPaneNarrow = 'stack' | 'first' | 'second'

/** What a pane can learn about the split around it, through `useSplitPane`. */
export interface SplitPaneState {
    /** Whether the split is narrower than its `narrowBelow`. */
    narrow: boolean
    /** The pane that shows alone, because of `only` or because the split is narrow. Null while both show. */
    alone: 'first' | 'second' | null
    /** Whether the panes are one above the other at their own heights on a phone, so that the split scrolls as one column. */
    flowing: boolean
}

const SplitPaneContext = createContext<SplitPaneState | null>(null)

/**
 * The split around a pane, or null outside a split. It tells whether the split is narrow and which
 * pane shows alone. A pane that shows alone can thus have a control that returns to the other pane.
 */
export function useSplitPane(): SplitPaneState | null {
    return useContext(SplitPaneContext)
}

/**
 * The share a split holds itself: kept in storage under `id` when it has one, and following a change
 * made under the same key elsewhere, such as another tab; in state otherwise.
 */
function useOwnShare(id: string | undefined): [number | undefined, (share: number | undefined) => void] {
    const key = id === undefined ? null : shareKey(id)
    const subscribe = useCallback((listener: () => void) => (key === null ? () => undefined : subscribeStored(key, listener)), [key])
    const raw = useSyncExternalStore(
        subscribe,
        () => (key === null ? null : readStored(key)),
        () => null,
    )
    const [own, setOwn] = useState<number | undefined>(undefined)
    const set = (share: number | undefined) => {
        if (id === undefined) setOwn(share)
        else keepShare(id, share)
    }
    return [key === null ? own : parseShare(raw), set]
}

/** The split's own size in pixels, measured as it is drawn and again whenever it resizes; null until then. */
function useRoom() {
    const root = useRef<HTMLDivElement>(null)
    const [room, setRoom] = useState<{ width: number; height: number } | null>(null)
    useLayoutEffect(() => {
        const element = root.current
        if (element === null) return
        const measure = () => {
            const width = element.clientWidth
            const height = element.clientHeight
            setRoom((previous) => (previous?.width === width && previous.height === height ? previous : { width, height }))
        }
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
    }, [])
    return { root, room }
}

export interface SplitPaneProps {
    /** The pane at the start, or at the top. */
    first: ReactNode
    /** The pane at the end, or at the bottom. */
    second: ReactNode
    /** `across` puts the panes side by side, and `down` puts one above the other. */
    direction?: SplitPaneDirection
    /** The first pane's share of the split, from 0 to 1, when the app controls it with `onShareChange`. */
    share?: number
    onShareChange?: (share: number) => void
    /** The share of the first pane at the start. A double click on the edge returns to it. */
    defaultShare?: number
    /** The minimum share of the first pane, from 0 to 1. */
    minShare?: number
    /** The maximum share of the first pane, from 0 to 1. */
    maxShare?: number
    /**
     * Keeps the share under this name in the browser's storage, so that it stays after a reload. It
     * has no effect while `share` controls it.
     */
    id?: string
    /** Whether a person can drag the edge between the panes to resize them. */
    resizable?: boolean
    /** What the split does when it is narrow: put its panes one above the other, or show only the first or the second. */
    narrow?: SplitPaneNarrow
    /** Shows only one pane at any width, and keeps the state of the other. An example is an editor while its preview is hidden. */
    only?: 'first' | 'second'
    /** The width in pixels below which the split is narrow. */
    narrowBelow?: number
    className?: string
    words?: Partial<SplitPaneWords>
}

/**
 * Two panes side by side (`across`) or one above the other (`down`), with a line between them. They
 * fill their box. A drag on the edge between them changes their sizes, within `minShare` and
 * `maxShare` of the first pane. The arrow keys also move the edge, and a double click or Enter
 * returns it to `defaultShare`.
 *
 * By default, the split keeps its own share, and starts at `defaultShare`. With an `id`, it keeps the
 * share in the browser's storage, or in memory where the browser refuses storage. The app can control
 * the share with `share` and `onShareChange`, and `resizable={false}` makes it fixed. A share is a
 * part of the split's length, so the panes keep their proportions when the window resizes.
 *
 * The split is narrow when it is narrower than `narrowBelow` pixels. This is the width of the split
 * itself and not of the window, so it works in any container. A narrow split with `across` puts its
 * panes one above the other with the same share of the height (`narrow="stack"`). Otherwise it shows
 * only the pane that `narrow` names, as a phone shows a list or the message that the user opened from
 * it.
 *
 * On a phone, a split with its panes one above the other flows. Each pane has its own height, but not
 * less than its share of the screen's height. Thus a pane that fills its box (a map, an editor) keeps
 * its space. The panes scroll together as one column. The box of the split scrolls where it has a
 * fixed height, and the page scrolls in other cases. The user cannot drag the edge there.
 *
 * `only` shows one pane alone at any width, for example when a reader hides the other. The hidden
 * pane stays mounted, so it returns in the same state. `useSplitPane` tells a pane whether it shows
 * alone.
 *
 * If a pane has one element as its content, that element fills the height of the pane, as in a cell
 * of a row. Each pane scrolls the content that does not fit. The line between the panes is in the
 * same place as a line at the edge of the first pane. Thus the two are one line, for example with the
 * edge of a column.
 */
export function SplitPane({
    first,
    second,
    direction = 'across',
    share,
    onShareChange,
    defaultShare = 0.5,
    minShare = 0.2,
    maxShare = 0.8,
    id,
    resizable = true,
    narrow: whenNarrow = 'stack',
    only,
    narrowBelow = 640,
    className,
    words: given,
}: SplitPaneProps) {
    const words = useWords(SPLIT_PANE_PART, given)
    const held = share !== undefined
    const [own, setOwn] = useOwnShare(held ? undefined : id)
    const clamp = (value: number) => clampShare(value, minShare, maxShare)
    const current = clamp(held ? share : (own ?? defaultShare))
    const changeable = !held || onShareChange !== undefined
    const set = (next: number) => {
        const value = clamp(next)
        if (!held) setOwn(value)
        onShareChange?.(value)
    }
    const reset = () => {
        if (!held) setOwn(undefined)
        onShareChange?.(clamp(defaultShare))
    }

    const { root, room } = useRoom()
    const firstPane = useRef<HTMLDivElement>(null)
    const phone = useIsMobile()
    const outer = useSplitPane()
    const narrow = room !== null && room.width < narrowBelow
    const { alone, across, flowing } = splitLayout({ direction, narrow, whenNarrow, only, phone })
    const length = room === null ? 0 : across ? room.width : room.height
    const pixels = (value: number) => Math.round(value * length)
    const size: CSSProperties | undefined =
        alone !== null ? undefined : flowing ? { minHeight: `${current * 100}svh` } : { [across ? 'width' : 'height']: `${current * 100}%` }

    // A pane's one child fills its height, as a cell of a row stretches; what overflows it scrolls in
    // the pane, or, while the split flows, the pane grows to hold it.
    const pane = cn('min-h-0 min-w-0 flex-col [&>:only-child]:min-h-0 [&>:only-child]:flex-1', !flowing && 'overflow-auto')
    // A flowing split scrolls as one column, unless a flowing split around it already does.
    const box = !flowing
        ? 'h-full min-h-0 w-full min-w-0 flex-1'
        : outer?.flowing === true
          ? 'w-full min-w-0 flex-none'
          : 'h-full min-h-0 w-full min-w-0 flex-1 overflow-y-auto'
    return (
        <SplitPaneContext.Provider value={{ narrow, alone, flowing }}>
            <div
                ref={root}
                data-slot="split-pane"
                data-direction={across ? 'across' : 'down'}
                data-narrow={narrow || undefined}
                data-flowing={flowing || undefined}
                className={cn('flex', box, across ? 'flex-row' : 'flex-col', className)}
            >
                <div
                    ref={firstPane}
                    data-slot="split-pane-first"
                    style={size}
                    className={cn(pane, alone === 'second' ? 'hidden' : 'flex', alone === null ? 'shrink-0' : 'flex-1')}
                >
                    {first}
                </div>
                {alone === null && (
                    // The rule lies over the first pane's last line of pixels, where a rule its content draws at its own edge falls too.
                    <span
                        aria-hidden
                        data-slot="split-pane-rule"
                        className={cn('z-1 shrink-0 bg-border-strong', across ? '-ml-px w-px' : '-mt-px h-px')}
                    />
                )}
                {alone === null && !flowing && resizable && changeable && room !== null && (
                    <ResizeHandle
                        target={firstPane}
                        size={pixels(current)}
                        onSize={(next) => set(length === 0 ? current : next / length)}
                        onReset={reset}
                        min={pixels(clamp(0))}
                        max={pixels(clamp(1))}
                        axis={across ? 'x' : 'y'}
                        follow={false}
                        label={words.resize}
                    />
                )}
                <div
                    data-slot="split-pane-second"
                    style={flowing ? { minHeight: `${(1 - current) * 100}svh` } : undefined}
                    className={cn(pane, flowing ? 'shrink-0' : 'flex-1', alone === 'first' ? 'hidden' : 'flex')}
                >
                    {second}
                </div>
            </div>
        </SplitPaneContext.Provider>
    )
}
