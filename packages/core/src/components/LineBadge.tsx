import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'

/**
 * A line's color: one of the chart palette's five (1 to 5), set by a theme with the charts', or a
 * kind color by name, as a chip's hue. Without one the badge is drawn in the foreground.
 */
export type LineHue = 1 | 2 | 3 | 4 | 5 | KindColor

/** The line's color as a solid block, its code in the page's own ground, which stands out on it in either scheme. */
const FILL: Record<LineHue, string> = {
    1: 'bg-chart-1',
    2: 'bg-chart-2',
    3: 'bg-chart-3',
    4: 'bg-chart-4',
    5: 'bg-chart-5',
    blue: 'bg-kind-blue',
    green: 'bg-kind-green',
    jade: 'bg-kind-jade',
    pink: 'bg-kind-pink',
    teal: 'bg-kind-teal',
    violet: 'bg-kind-violet',
}

export type LineBadgeSize = 'sm' | 'md' | 'lg'

const SIZE: Record<LineBadgeSize, string> = {
    sm: 'h-4 min-w-7 px-1 text-2xs',
    md: 'h-5 min-w-9 px-1.5 text-badge',
    lg: 'h-8 min-w-14 px-2 text-base',
}

export interface LineBadgeProps {
    /** The line's code, such as R13 or L1. */
    code: string
    /** The line's color. */
    hue?: LineHue
    /** What the line is called, such as where it runs: said to a screen reader after the code, and shown on hover. */
    name?: string
    size?: LineBadgeSize
    className?: string
}

/**
 * A transit line's code in its color: a small solid block, as a departure board, a timetable or a
 * notice names a line. The code is drawn in the page's ground on the color, so it stands out in the
 * light scheme and the dark one alike, and a theme recolors every line at once.
 */
export function LineBadge({ code, hue, name, size = 'md', className }: LineBadgeProps) {
    return (
        <span
            data-slot="line-badge"
            title={name}
            aria-label={name === undefined ? undefined : `${code} ${name}`}
            className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-mini font-semibold tracking-tight whitespace-nowrap text-background tabular-nums',
                hue === undefined ? 'bg-foreground' : FILL[hue],
                SIZE[size],
                className,
            )}
        >
            {code}
        </span>
    )
}
