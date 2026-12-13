import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { deltaDirection } from '../Stat'

/** A panel head's headline figure: its value, the change with its arrow, and what the change is against. */
export interface PanelFigureProps {
    value: ReactNode
    unit?: ReactNode
    /** The change written for a reader: `+40%`, `-3`, or as a locale writes it (`−3`). */
    change?: string
    /** Which way the change goes, for its arrow; by its sign when omitted, as `Stat`'s `direction`. */
    direction?: 'up' | 'down' | 'flat'
    /** Whether the change is good news (its ink good) or bad (critical); muted when omitted. */
    good?: boolean
    /** What the change is against, such as `vs. yesterday at this time`. */
    compared?: ReactNode
    className?: string
}

/**
 * The figure a dashboard panel writes in its head beside the title, on one line at the title's
 * height: the value at the head's text size and weight, its unit, the change with an arrow in good
 * or critical ink, then what the change is against, quiet and cut short.
 */
export function PanelFigure({ value, unit, change, direction, good, compared, className }: PanelFigureProps) {
    const way = direction ?? deltaDirection(change)
    return (
        <span className={cn('flex min-w-0 items-center gap-1.5 text-xs', className)}>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
                {value}
                {unit !== undefined && <span className="ml-0.5 text-xs font-normal text-muted-foreground">{unit}</span>}
            </span>
            {change !== undefined && (
                <span
                    className={cn(
                        'flex shrink-0 items-center gap-0.5 text-xs font-medium tabular-nums',
                        good === undefined ? 'text-muted-foreground' : good ? 'text-good-ink' : 'text-critical-ink',
                    )}
                >
                    {way === 'flat' ? (
                        <ArrowRight className="size-3.5 shrink-0" aria-hidden />
                    ) : way === 'down' ? (
                        <ArrowDownRight className="size-3.5 shrink-0" aria-hidden />
                    ) : (
                        <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                    )}
                    {change}
                </span>
            )}
            {compared !== undefined && <span className="min-w-0 truncate text-xs text-muted-foreground">{compared}</span>}
        </span>
    )
}
