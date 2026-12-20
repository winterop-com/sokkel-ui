'use client'

import { Progress as ProgressPrimitive } from '@base-ui/react/progress'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { DOWNLOAD_BUTTON_PART } from './DownloadButton.shared'
import { PROGRESS_RING_PART } from './ui/progress-ring.shared'
import { ProgressIndicator, ProgressTrack } from './ui/progress'
import { progressCountChars, progressDone, progressState, type ProgressCellState, type ProgressCellTone } from './ProgressCell.shared'

export {
    progressCountChars,
    progressDone,
    progressShare,
    progressState,
    type ProgressCellState,
    type ProgressCellTone,
} from './ProgressCell.shared'

/** The words a progress cell says, both another part's: `progressRing.label` and `downloadButton.progress`. */
export interface ProgressCellWords {
    /** Its name to a screen reader: "Progress". */
    label: string
    /** Its value to a screen reader: "2 of 3". */
    value: (count: number, total: number) => string
}

export interface ProgressCellProps {
    /** The steps done. Past `max` it reads as `max`. */
    value: number
    /** The steps in all. */
    max: number
    /** The bar's paint while partial: `primary` (the default) or `good`. A done bar is good and a failed one critical either way. */
    tone?: ProgressCellTone
    /** It stopped where it failed: the bar in critical and the count in critical-ink, at any count. */
    failed?: boolean
    /** Faded to the disabled opacity, for a row that is no longer going (cancelled, older); a quiet done bar still reads as done. */
    quiet?: boolean
    /**
     * The count's room in figures, so the bars in a column line up when the counts differ: the widest
     * count the column holds (`12/12` is 5). By default the room `max/max` takes.
     */
    countChars?: number
    /** Its words, over the catalog's. */
    words?: Partial<ProgressCellWords>
    className?: string
}

/** The bar's paint in each state. */
const FILL: Record<ProgressCellState, string> = {
    rest: 'bg-primary',
    good: 'bg-good',
    done: 'bg-good',
    zero: 'bg-primary',
    failed: 'bg-critical',
}

/** The count's ink in each state: one step quieter with nothing done. */
const INK: Record<ProgressCellState, string> = {
    rest: 'text-muted-foreground',
    good: 'text-muted-foreground',
    done: 'text-muted-foreground',
    zero: 'text-faint',
    failed: 'text-critical-ink',
}

/**
 * How far a thing with counted steps has come, small enough for a table's cell: a thin bar on its
 * track and the count after it (`2/3`) in the code face. Partial in primary (or good with
 * `tone="good"`), good once every step is done, critical when `failed`; the count fainter with
 * nothing done; faded when `quiet`. A progressbar to a screen reader, its value said "2 of 3". A
 * column of them sorts by `progressShare`.
 */
function ProgressCell({
    value,
    max,
    tone = 'primary',
    failed = false,
    quiet = false,
    countChars,
    words: given,
    className,
}: ProgressCellProps) {
    const ring = useWords(PROGRESS_RING_PART)
    const download = useWords(DOWNLOAD_BUTTON_PART)
    const words: ProgressCellWords = { label: ring.label, value: download.progress, ...given }
    const total = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 0
    const done = progressDone(value, max)
    const state = progressState(value, max, { failed, tone })
    const said = words.value(done, total)
    return (
        <ProgressPrimitive.Root
            value={done}
            min={0}
            max={Math.max(1, total)}
            getAriaValueText={() => said}
            aria-label={words.label}
            data-slot="progress-cell"
            data-state={state}
            className={cn('flex w-full min-w-0 items-center gap-2', quiet && 'opacity-disabled', className)}
        >
            <ProgressTrack data-slot="progress-cell-track" className="min-w-12 flex-1">
                <ProgressIndicator data-slot="progress-cell-indicator" className={cn('rounded-full', FILL[state])} />
            </ProgressTrack>
            <span
                aria-hidden
                data-slot="progress-cell-count"
                className={cn('shrink-0 font-mono text-xs whitespace-nowrap tabular-nums', INK[state])}
                style={{ minWidth: `${String(countChars ?? progressCountChars(total))}ch` }}
            >
                {`${String(done)}/${String(total)}`}
            </span>
        </ProgressPrimitive.Root>
    )
}

export { ProgressCell }
