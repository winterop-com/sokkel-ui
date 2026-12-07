/**
 * Every loading look the library draws, one for each kind of wait:
 * - `LoadingBar`, a thin bar along an edge, filled when the progress is known and sliding when not;
 * - `PageProgress`, that bar along the top of a page while it loads;
 * - `LoadingOverlay`, content loading again, dimmed in place under the bar;
 * - `ListSkeleton`, a list's first load, in the shape of its rows or cards (the `Skeleton` primitive);
 * - `Pending`, a wait of unknown length filling a region, a centered `Spinner` after a moment.
 * Inline, beside words or in a button (`busy`), the `Spinner` primitive stands alone.
 */
import { useEffect, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords, type WordsPart } from '../lib/words'
import { Skeleton } from './ui/skeleton'
import { Spinner } from './ui/spinner'

/** The words the loading parts say to a screen reader, each overridden by a part's own `label`. */
export interface LoadingWords {
    /** A bar's, an overlay's, a skeleton's and a pending spinner's name. */
    label: string
    /** `PageProgress`'s name. */
    page: string
}

export const LOADING_WORDS: LoadingWords = { label: 'Loading', page: 'Loading the page' }

/** Where a catalog holds the loading parts' words. */
export const LOADING_PART: WordsPart<LoadingWords> = { id: 'loading', words: LOADING_WORDS }

/** Whether a wait has lasted `delay` milliseconds; false again as soon as it is over. */
export function useLongWait(waiting: boolean, delay: number): boolean {
    const [long, setLong] = useState(waiting && delay <= 0)
    useEffect(() => {
        if (!waiting) {
            setLong(false)
            return
        }
        if (delay <= 0) {
            setLong(true)
            return
        }
        const timer = setTimeout(() => setLong(true), delay)
        return () => clearTimeout(timer)
    }, [waiting, delay])
    return long
}

/**
 * A loading bar's color: `primary` in the primary color, `muted` in the muted ink, `current` in the
 * ink of the words around it, for a line inside a row or a chip of its own tone.
 */
export type LoadingBarTone = 'primary' | 'muted' | 'current'

const TRACK: Record<LoadingBarTone, string> = { primary: 'bg-primary/15', muted: 'bg-muted', current: 'bg-current/15' }
const FILL: Record<LoadingBarTone, string> = { primary: 'bg-primary', muted: 'bg-muted-foreground', current: 'bg-current' }

export interface LoadingBarProps {
    value?: number | null
    label?: string
    tone?: LoadingBarTone
    className?: string
}

/**
 * A thin bar for a wait: filled to `value` (0 to 100) when the progress is known, a sliding segment
 * when it is not. It takes the width it is given; `tone="current"` draws it in the ink around it, so
 * a line under a row's words or in a critical notice wears their color.
 */
export function LoadingBar({ value = null, label: given, tone = 'primary', className }: LoadingBarProps) {
    const words = useWords(LOADING_PART)
    const label = given ?? words.label
    const known = value !== null
    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={known ? 0 : undefined}
            aria-valuemax={known ? 100 : undefined}
            aria-valuenow={known ? Math.round(value) : undefined}
            className={cn('relative h-0.5 w-full overflow-hidden', TRACK[tone], className)}
        >
            <span
                className={cn(
                    'absolute inset-y-0 left-0 rounded-full',
                    FILL[tone],
                    known ? 'transition-[width] duration-300 ease-motion' : 'w-2/5 animate-[loading-slide_1.4s_ease-in-out_infinite]',
                )}
                style={known ? { width: `${Math.max(0, Math.min(100, value))}%` } : undefined}
            />
        </div>
    )
}

export interface PageProgressProps {
    loading: boolean
    value?: number | null
    delay?: number
    fixed?: boolean
    label?: string
}

/**
 * The bar along the top of a page while it loads: shown only once the load has taken `delay`
 * milliseconds, it runs to the end and fades when the load is over. Placed in the shell's top bar
 * or at the top of a page; `fixed` pins it to the window's top edge instead.
 */
export function PageProgress({ loading, value = null, delay = 200, fixed = false, label: given }: PageProgressProps) {
    const words = useWords(LOADING_PART)
    const label = given ?? words.page
    const long = useLongWait(loading, delay)
    const [finishing, setFinishing] = useState(false)
    const [shown, setShown] = useState(false)
    useEffect(() => {
        if (long) {
            setShown(true)
            setFinishing(false)
            return
        }
        if (!shown) return
        setFinishing(true)
        const timer = setTimeout(() => {
            setShown(false)
            setFinishing(false)
        }, 400)
        return () => clearTimeout(timer)
    }, [long, shown])
    if (!shown) return null
    return (
        <div
            className={cn(
                'pointer-events-none inset-x-0 top-0 z-dialog transition-opacity duration-300',
                fixed ? 'fixed' : 'absolute',
                finishing && 'opacity-0',
            )}
        >
            <LoadingBar value={finishing ? 100 : value} label={label} className="h-0.75 bg-transparent" />
        </div>
    )
}

export interface LoadingOverlayProps {
    loading: boolean
    delay?: number
    label?: string
    className?: string
    children: ReactNode
}

/**
 * An element that is loading again: once the wait has taken `delay` milliseconds its content dims
 * and stops taking input, a bar runs along its top edge, and a screen reader hears that it is
 * busy. The content stays in place, so nothing jumps when it returns.
 */
export function LoadingOverlay({ loading, delay = 300, label: given, className, children }: LoadingOverlayProps) {
    const words = useWords(LOADING_PART)
    const label = given ?? words.label
    const long = useLongWait(loading, delay)
    return (
        <div aria-busy={loading || undefined} className={cn('relative', className)}>
            {/* A column that fills the element, so content set to grow fills an element stretched taller than it, as a panel in a row is. */}
            <div
                className={cn(
                    'flex min-h-0 flex-1 flex-col transition-opacity duration-base',
                    long && 'pointer-events-none opacity-50 select-none',
                )}
            >
                {children}
            </div>
            {long && (
                <div className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden rounded-t-[inherit]">
                    <LoadingBar label={label} className="bg-transparent" />
                </div>
            )}
        </div>
    )
}

const LENGTHS = ['w-full', 'w-4/5', 'w-2/3', 'w-3/4']
/** A skeleton bar: the primitive's pulse on a smaller corner, still where motion is reduced. */
const BAR = 'rounded-sm motion-reduce:animate-none'

export interface ListSkeletonProps {
    rows: number
    kind?: 'row' | 'card'
    label?: string
    className?: string
}

/**
 * The shape of a list before its rows arrive: rows of uneven length with a short value at the
 * end, or a grid of cards. It holds the list's height, so the page does not jump when it fills.
 */
export function ListSkeleton({ rows, kind = 'row', label: given, className }: ListSkeletonProps) {
    const words = useWords(LOADING_PART)
    const label = given ?? words.label
    const places = Array.from({ length: rows }, (_, index) => index)
    if (kind === 'card') {
        return (
            <div role="status" aria-label={label} className={cn('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4', className)}>
                {places.map((place) => (
                    <div key={place} className="flex flex-col gap-2 rounded-surface border border-border p-3">
                        <Skeleton className={cn(BAR, 'h-3 w-1/2')} />
                        <Skeleton className={cn(BAR, 'h-3', LENGTHS[place % LENGTHS.length])} />
                        <Skeleton className={cn(BAR, 'h-3 w-1/3')} />
                    </div>
                ))}
            </div>
        )
    }
    return (
        <div role="status" aria-label={label} className={className}>
            {places.map((place) => (
                <div key={place} className="flex h-(--density-row) min-h-9 items-center gap-3 border-b border-border px-3 last:border-b-0">
                    <div className="min-w-0 flex-1">
                        <Skeleton className={cn(BAR, 'h-3', LENGTHS[place % LENGTHS.length])} />
                    </div>
                    <Skeleton className={cn(BAR, 'h-3 w-12 shrink-0')} />
                </div>
            ))}
        </div>
    )
}

export interface PendingProps {
    label?: string
    className?: string
}

/**
 * A spinner for a wait of unknown length that appears only after a quarter second, so a fast
 * answer never flashes it. It centers itself in the space it is given.
 */
export function Pending({ label: given, className }: PendingProps) {
    const words = useWords(LOADING_PART)
    const label = given ?? words.label
    return (
        <div role="status" aria-label={label} className={cn('flex h-full min-h-24 items-center justify-center p-8', className)}>
            <Spinner
                aria-hidden
                role={undefined}
                aria-label={undefined}
                className="size-6 animate-[spin_1s_linear_infinite,pending-in_150ms_ease-out_250ms_forwards] text-muted-foreground opacity-0 motion-reduce:animate-[pending-in_150ms_ease-out_250ms_forwards]"
            />
        </div>
    )
}
