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

/** The words a split says. */
export interface SplitPaneWords {
    /** The name of the edge between the panes, which drags to resize them. */
    resize: string
}

/** How a split lays out its two panes: side by side, or one over the other. */
export type SplitPaneDirection = 'across' | 'down'

/** What a split does once it is narrow: stack its panes one over the other, or show only one of them. */
export type SplitPaneNarrow = 'stack' | 'first' | 'second'

/** What a pane can ask of the split around it, through `useSplitPane`. */
export interface SplitPaneState {
    /** Whether the split is narrower than its `narrowBelow`. */
    narrow: boolean
    /** The pane shown alone, by `only` or while the split is narrow, or null while both are shown. */
    alone: 'first' | 'second' | null
    /** Whether the panes are stacked at their own heights on a phone, the split scrolling as one column. */
    flowing: boolean
}

const SplitPaneContext = createContext<SplitPaneState | null>(null)

/**
 * The split a pane is drawn in, or null outside one: whether it is narrow and which pane it shows
 * alone, so the pane shown alone can offer a way back to the other.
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
    /** The pane at the start, or on top. */
    first: ReactNode
    /** The pane at the end, or underneath. */
    second: ReactNode
    /** `across` sets the panes side by side, `down` one over the other. */
    direction?: SplitPaneDirection
    /** The first pane's share of the split, from 0 to 1, held from outside with `onShareChange`. */
    share?: number
    onShareChange?: (share: number) => void
    /** The share the first pane starts at and a double click on the edge returns to. */
    defaultShare?: number
    /** The least share the first pane can be given, from 0 to 1. */
    minShare?: number
    /** The most share the first pane can be given, from 0 to 1. */
    maxShare?: number
    /** Remembers the share under this name in the browser's storage, so it outlasts a reload; unused while `share` holds it. */
    id?: string
    /** Whether the edge between the panes drags to resize them. */
    resizable?: boolean
    /** What the split does once it is narrow: stacks its panes, or shows only the first or the second. */
    narrow?: SplitPaneNarrow
    /** Shows one pane alone at any width, the other kept as it was, such as an editor while its preview is off. */
    only?: 'first' | 'second'
    /** The width in pixels below which the split is narrow. */
    narrowBelow?: number
    className?: string
    words?: Partial<SplitPaneWords>
}

/**
 * Two panes side by side (`across`) or one over the other (`down`), filling the box they are given,
 * with a rule between them. The edge between them drags to share the room differently, within
 * `minShare` and `maxShare` of the first pane, moves by the arrow keys, and goes back to
 * `defaultShare` on a double click or Enter.
 *
 * Left to itself the split holds its own share from `defaultShare`, and with an `id` remembers it in
 * the browser's storage (in memory where storage is refused); `share` with `onShareChange` holds it
 * from outside, and `resizable={false}` keeps it fixed. A share is a part of the split's length, so
 * the panes keep their proportions as the window resizes.
 *
 * Narrower than `narrowBelow` pixels, measured on the split itself rather than the window so it
 * holds in any container, a split across stacks its panes one over the other with the same share
 * of the height (`narrow="stack"`), or shows only the pane `narrow` names, as a phone shows a list
 * or the message opened from it. On a phone a stacked split flows: each pane takes its own height,
 * at least its share of the screen's so a pane that fills its box (a map, an editor) keeps room, and
 * the panes scroll together as one column, the split's own box scrolling where it is held to a
 * height and the page otherwise; the edge does not drag there. `only` shows one pane alone at any width, as a reader turns the
 * other off; the hidden pane stays mounted, so it comes back as it was left. `useSplitPane` tells a
 * pane whether it is shown alone.
 *
 * What a pane is given as one element fills the pane's height, as a cell of a row does, and each pane
 * scrolls what does not fit in it. The rule between the panes lies where a rule of the first pane's
 * own, such as a column's edge, would fall, so the two are one line.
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
