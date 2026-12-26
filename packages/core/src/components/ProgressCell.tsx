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

/** The words of a progress cell. Both come from other parts: `progressRing.label` and `downloadButton.progress`. */
export interface ProgressCellWords {
    /** Its name for a screen reader: "Progress". */
    label: string
    /** Its value for a screen reader: "2 of 3". */
    value: (count: number, total: number) => string
}

export interface ProgressCellProps {
    /** The number of steps done. A value above `max` counts as `max`. */
    value: number
    /** The total number of steps. */
    max: number
    /**
     * The color of the bar while it is partial: `primary` (the default) or `good`. A complete bar
     * is always good, and a failed one is always critical.
     */
    tone?: ProgressCellTone
    /** The work stopped because it failed. The bar is in critical and the count in critical-ink, at every count. */
    failed?: boolean
    /**
     * Fades the cell to the disabled opacity, for a row that no longer runs (cancelled, older). A
     * quiet bar that is complete still looks complete.
     */
    quiet?: boolean
    /**
     * The width of the count in characters, so that the bars in a column align when the counts
     * differ. Use the widest count in the column (`12/12` is 5). The default is the width of
     * `max/max`.
     */
    countChars?: number
    /** The words of this cell, which override those of the catalog. */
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
 * The progress of a thing with counted steps, small enough for a table's cell. It is a thin bar on
 * its track, with the count after it (`2/3`) in the code face. A partial bar is primary, or good
 * with `tone="good"`. It is good when all the steps are done, and critical when `failed`. The count
 * is fainter when no step is done, and `quiet` fades the cell.
 *
 * For a screen reader, it is a progressbar with the value "2 of 3". A column of cells sorts by
 * `progressShare`.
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
