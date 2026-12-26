'use client'

import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'
import type { HealthStatus, RunStatus, StatusColor, StatusMap } from '../lib/status'
import { Dot } from './Dot'
import { useStatus, useStatusDot } from './StatusProvider'

export type { HealthStatus, RunStatus, StatusColor, StatusDefinition, StatusMap } from '../lib/status'

/**
 * The states that a status chip knows by default. They are those of a run, each in its own status
 * color, and those of a health check, in a kind color.
 */
export type Status = RunStatus | HealthStatus

/** Each color as a chip: a faint wash of it with its ink, a skip as a dashed edge. */
const CHIP: Record<StatusColor, string> = {
    good: 'bg-good/15 text-good-ink',
    critical: 'bg-critical/15 text-critical-ink',
    warning: 'bg-warning/15 text-warning-ink',
    info: 'bg-info/15 text-info-ink',
    neutral: 'bg-faint/15 text-muted-foreground',
    succeeded: 'bg-status-succeeded/15 text-status-succeeded-ink',
    failed: 'bg-status-failed/15 text-status-failed-ink',
    running: 'bg-status-running/15 text-status-running-ink',
    queued: 'bg-status-queued/15 text-status-queued-ink',
    pending: 'bg-status-pending/15 text-status-pending-ink',
    waiting: 'bg-status-waiting/15 text-status-waiting-ink',
    cancelled: 'bg-status-cancelled/15 text-status-cancelled-ink',
    skipped: 'border border-dashed border-status-skipped/50 text-status-skipped-ink',
    completed_with_errors: 'bg-status-completed-with-errors/15 text-status-completed-with-errors-ink',
}

/** A live state's dot pulses; motion.css stills it with the motion setting. */
const LIVE = 'animate-live'

export interface StatusChipProps extends Omit<ComponentProps<'span'>, 'children'> {
    /** A run or health state, or any state that the app names in `statuses` or a `StatusProvider`. */
    status: Status | (string & {})
    /** The words of the chip, in place of those in the map. */
    label?: string
    /** States for only this chip, with priority over those of the provider. */
    statuses?: StatusMap
    /**
     * Shows a status dot before the word, the same 8px `Dot` as in other parts. The dot of a live
     * state pulses (`live` on its definition, and the running color by default). The default comes
     * from the nearest `StatusProvider`.
     */
    dot?: boolean
}

/**
 * A state as a small chip: the color of the state on a light tint of it, with the word in lower
 * case. The chip knows the run states by default. The app's own states (`draft`, `review`,
 * `published`) get their words and a color from `statuses` or from a `StatusProvider` around the
 * app. The color is good, critical, warning, info, neutral, or that of a run state. `label`
 * replaces the word, for one chip that shows more, such as a count.
 */
export function StatusChip({ status, label, statuses, dot: given, className, ...props }: StatusChipProps) {
    const look = useStatus(status, statuses)
    const provided = useStatusDot()
    const dot = given ?? provided
    return (
        <span
            data-status={status}
            {...props}
            className={cn(
                'inline-flex w-fit items-center gap-1 rounded-chip px-1.5 py-0.5 text-badge whitespace-nowrap',
                CHIP[look.color],
                className,
            )}
        >
            {dot && <Dot color={look.css} size="md" className={cn(look.live && LIVE)} />}
            {label ?? look.label}
        </span>
    )
}
