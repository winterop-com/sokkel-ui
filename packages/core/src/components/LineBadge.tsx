import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'

/**
 * A line's color. It is one of the chart palette's five colors (1 to 5), which a theme sets with
 * those of the charts. It can also be a kind color by name, like a chip's hue. Without one, the
 * badge has the foreground color.
 */
export type LineHue = 1 | 2 | 3 | 4 | 5 | KindColor

/** The line's color as a solid block, its code in the page's own ground; a chart color's block is its badge shade, deepened where the ground needs it to read. */
const FILL: Record<LineHue, string> = {
    1: 'bg-chart-1-badge',
    2: 'bg-chart-2-badge',
    3: 'bg-chart-3-badge',
    4: 'bg-chart-4-badge',
    5: 'bg-chart-5-badge',
    blue: 'bg-kind-blue-ink',
    green: 'bg-kind-green-ink',
    jade: 'bg-kind-jade-ink',
    pink: 'bg-kind-pink-ink',
    teal: 'bg-kind-teal-ink',
    violet: 'bg-kind-violet-ink',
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
    /** The line's color from the theme. */
    hue?: LineHue
    /**
     * The line's own color, any CSS color, such as the one from its operator. It replaces `hue` and
     * is the same in the light and the dark scheme.
     */
    color?: string
    /** The code's color on `color`. The default is the light ink that goes on a fill. */
    ink?: string
    /** The name of the line, such as its route. A screen reader reads it after the code, and it shows on hover. */
    name?: string
    size?: LineBadgeSize
    className?: string
}

/**
 * A transit line's code in its color. It is a small solid block, as on a departure board, in a
 * timetable or in a notice. With a theme's hue, the code has the page's background color on the
 * hue. Thus it is clear in the light and the dark scheme, and a theme can change the color of every
 * line. With the line's own `color`, the badge keeps the operator's look in both schemes, and its
 * code is in `ink`.
 */
export function LineBadge({ code, hue, color, ink, name, size = 'md', className }: LineBadgeProps) {
    return (
        <span
            data-slot="line-badge"
            title={name}
            aria-label={name === undefined ? undefined : `${code} ${name}`}
            style={color === undefined ? undefined : { background: color, color: ink }}
            className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-mini font-semibold tracking-tight whitespace-nowrap tabular-nums',
                color !== undefined
                    ? 'text-on-fill'
                    : hue === undefined
                      ? 'bg-foreground text-background'
                      : cn(FILL[hue], 'text-background'),
                SIZE[size],
                className,
            )}
        >
            {code}
        </span>
    )
}
