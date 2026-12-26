import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { deltaDirection } from '../Stat'

/** The main figure in the head of a panel: its value, the change with its arrow, and the basis of the comparison. */
export interface PanelFigureProps {
    value: ReactNode
    unit?: ReactNode
    /** The change as text: `+40%`, `-3`, or in the form of a locale (`−3`). */
    change?: string
    /** The direction of the change, for its arrow. By default it comes from the sign, as with the `direction` of `Stat`. */
    direction?: 'up' | 'down' | 'flat'
    /** Whether the change is good (in the good ink) or bad (in the critical ink). Without it, the change is muted. */
    good?: boolean
    /** What the change is compared with, such as `vs. yesterday at this time`. */
    compared?: ReactNode
    className?: string
}

/**
 * The figure in the head of a dashboard panel, beside the title. It is on one line at the height of
 * the title. The value has the text size and weight of the head. Then come its unit, the change
 * with an arrow in the good or critical ink, and what the change is compared with. This last part
 * is quiet, and is cut when it does not fit.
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
