import { cn } from '../../lib/cn'
import { useWords, type WordsPart } from '../../lib/words'

export interface ProgressRingProps {
    value: number
    label?: string
    className?: string
}

/** The words a progress ring says; `label` gives its own. */
export interface ProgressRingWords {
    label: string
}

export const PROGRESS_RING_WORDS: ProgressRingWords = { label: 'Progress' }

/** Where a catalog holds the words a progress ring says. */
export const PROGRESS_RING_PART: WordsPart<ProgressRingWords> = { id: 'progressRing', words: PROGRESS_RING_WORDS }

/**
 * How far a piece of work has come, drawn as a ring that fills clockwise from the top: an upload,
 * a download. `value` runs from 0 to 1. For work with no known end, use `Spinner`.
 */
function ProgressRing({ value, label: givenLabel, className }: ProgressRingProps) {
    const words = useWords(PROGRESS_RING_PART)
    const label = givenLabel ?? words.label
    const share = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
    const radius = 6
    const around = 2 * Math.PI * radius
    return (
        <svg
            data-slot="progress-ring"
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(share * 100)}
            viewBox="0 0 16 16"
            className={cn('size-4 -rotate-90', className)}
        >
            <circle cx="8" cy="8" r={radius} fill="none" strokeWidth="2" className="stroke-muted" />
            <circle
                cx="8"
                cy="8"
                r={radius}
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={around}
                strokeDashoffset={around * (1 - share)}
                className="stroke-primary transition-[stroke-dashoffset] duration-base motion-reduce:transition-none"
            />
        </svg>
    )
}

export { ProgressRing }
