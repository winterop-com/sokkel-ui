import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Dot } from './Dot'
import { Link } from './Link'
import { StatValue } from './stat-value'

/** The type steps a value takes, largest first, until its own width fits its row. */
const PLAIN_STEPS = ['text-page', 'text-base', 'text-sm', 'text-xs', 'text-2xs'] as const
const TILE_STEPS = ['text-statistic', ...PLAIN_STEPS] as const
const HERO_STEPS = ['text-statistic-hero', ...TILE_STEPS] as const

/**
 * The direction of a change from its text. It is down when the text starts with a minus, which is the
 * hyphen-minus or the minus sign (U+2212) of some locales. Otherwise it is up.
 */
export function deltaDirection(delta: string | undefined): 'up' | 'down' {
    const sign = delta?.trimStart()[0]
    return sign === '-' || sign === '\u2212' ? 'down' : 'up'
}

export interface StatProps {
    label: ReactNode
    value: ReactNode
    unit?: ReactNode
    /** The change as text for a reader: `+12%`, `-0.4s`, or in the form of a locale (`−12 %`). */
    change?: string
    /**
     * The direction of the change, for its arrow: up, down, or flat (an arrow across). The default is
     * down if `change` starts with a minus (`-` or the minus sign `−`), and up otherwise. Give it where
     * the text does not show the direction, such as `(3)` or a sign after the number.
     */
    direction?: 'up' | 'down' | 'flat'
    /** Whether the change is an improvement. Without it, the change is neutral. */
    good?: boolean
    /** A short qualifier under the number: `vs last week`. */
    note?: ReactNode
    /** A small chart under the number, such as a sparkline. */
    trend?: ReactNode
    /** The CSS color of a dot before the label, such as a status token: `var(--status-running)`. */
    dot?: string
    /** `plain` is for use inside another surface. `tile` is a separate card. */
    variant?: 'plain' | 'tile'
    /** The address that the tile opens, such as a list with a filter for the things that it counts. */
    href?: string
    onSelect?: () => void
    /** Gives the tile an edge in the color of its dot, for a count that needs work. */
    emphasis?: boolean
    /** `lg` shows the number at the display size, for the one most important number, larger than those beside it. */
    size?: 'md' | 'lg'
    className?: string
}

/**
 * One number with what it counts: the runs today, the failure rate, the median duration. A change since
 * an earlier period shows beside it. Its color tells whether the change is good. The caller sets this,
 * because more failures and more runs have opposite meanings.
 *
 * `dot` puts the color of a state before the label, so that a row of counts shows its states:
 * submitted, approved, returned. As a `tile`, it is a separate card. The label has the text color, the
 * number has the size of a statistic, and the note under it wraps. With `href` or `onSelect`, the full
 * tile is one control that opens what it counts, such as a list with a filter for that state.
 *
 * `emphasis` gives an edge in the color of the dot to the one tile that needs work. It is then
 * different from the counts of the past. `size="lg"` makes its number larger than those of the other
 * tiles. The value stays on one line and never breaks inside a number. If the space is too small, it
 * uses smaller steps of the type scale until it fits.
 */
export function Stat({
    label,
    value,
    unit,
    change,
    direction,
    good,
    note,
    trend,
    dot,
    variant = 'plain',
    href,
    onSelect,
    emphasis = false,
    size = 'md',
    className,
}: StatProps) {
    const way = direction ?? deltaDirection(change)
    const tile = variant === 'tile'
    const interactive = href !== undefined || onSelect !== undefined
    const Cover = href !== undefined ? Link : 'button'
    // The cover takes the pointer for the whole tile, so what is drawn over it lets the pointer through.
    const through = interactive && 'pointer-events-none'
    const style = dot === undefined ? undefined : ({ '--stat-tone': dot } as CSSProperties)
    return (
        <div
            style={style}
            className={cn(
                'relative flex min-w-0 flex-col gap-1',
                // A tile is sized by what holds it, so its value can step down when that is narrow.
                tile && '@container/stat',
                tile && 'rounded-surface border border-border-strong bg-card p-4 text-card-foreground transition-colors',
                tile && interactive && 'hover:border-foreground/25 hover:bg-hover',
                tile && emphasis && dot !== undefined && 'border-[color-mix(in_oklab,var(--stat-tone)_55%,transparent)]',
                className,
            )}
        >
            {interactive && (
                <Cover
                    {...(href !== undefined ? { href } : { type: 'button' as const, onClick: onSelect })}
                    className={cn(
                        'absolute inset-0 outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                        tile && 'rounded-surface',
                    )}
                >
                    <span className="sr-only">
                        {typeof label === 'string' ? label : null} {typeof value === 'string' || typeof value === 'number' ? value : null}
                    </span>
                </Cover>
            )}
            <span
                className={cn(
                    through,
                    'flex min-w-0 items-center gap-2',
                    tile ? 'text-label text-foreground' : 'text-xs text-muted-foreground',
                )}
            >
                {dot !== undefined && <Dot color={dot} size={tile ? 'lg' : 'sm'} />}
                <span className="truncate">{label}</span>
            </span>
            <div className={cn(through, 'flex min-w-0 flex-wrap items-baseline gap-x-2', tile && 'mt-1')}>
                <StatValue
                    value={value}
                    base="min-w-0 font-semibold tabular-nums"
                    steps={size === 'lg' ? HERO_STEPS : tile ? TILE_STEPS : PLAIN_STEPS}
                    guess={
                        size === 'lg'
                            ? 'text-statistic-hero @max-[12rem]/stat:text-statistic @max-[8rem]/stat:text-page'
                            : tile
                              ? 'text-statistic @max-[8rem]/stat:text-page @max-[5.5rem]/stat:text-base'
                              : 'text-page'
                    }
                />
                {unit !== undefined && <span className="text-sm text-muted-foreground">{unit}</span>}
                {change !== undefined && (
                    <span
                        className={cn(
                            'flex items-center gap-0.5 text-xs font-medium tabular-nums',
                            good === undefined ? 'text-muted-foreground' : good ? 'text-good-ink' : 'text-critical-ink',
                        )}
                    >
                        {way === 'flat' ? (
                            <ArrowRight className="size-3.5" aria-hidden />
                        ) : way === 'down' ? (
                            <ArrowDownRight className="size-3.5" aria-hidden />
                        ) : (
                            <ArrowUpRight className="size-3.5" aria-hidden />
                        )}
                        {change}
                    </span>
                )}
            </div>
            {note !== undefined && (
                <span
                    data-slot="stat-note"
                    className={cn(through, tile ? 'text-help text-pretty text-muted-foreground' : 'text-xs text-muted-foreground')}
                >
                    {note}
                </span>
            )}
            {trend !== undefined && (
                <div data-slot="stat-trend" className={cn(through, 'mt-1')}>
                    {trend}
                </div>
            )}
        </div>
    )
}

export interface SparklineProps {
    values: readonly number[]
    width?: number
    height?: number
    tone?: 'primary' | 'good' | 'warning' | 'critical' | 'muted'
    /** The content of the line, for a screen reader. */
    label: string
}

/**
 * A small line of values without axes, for the trend under a stat. The space between the values is
 * equal, and the last one has a mark.
 */
export function Sparkline({ values, width = 120, height = 28, tone = 'primary', label }: SparklineProps) {
    if (values.length === 0) return null
    const min = Math.min(...values)
    const max = Math.max(...values)
    const span = max - min || 1
    const step = values.length > 1 ? (width - 4) / (values.length - 1) : 0
    const points = values.map((value, index) => [2 + index * step, 2 + (height - 4) * (1 - (value - min) / span)] as const)
    const path = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
    const [lastX, lastY] = points[points.length - 1]
    const ink = {
        primary: 'text-primary',
        good: 'text-good',
        warning: 'text-warning',
        critical: 'text-critical',
        muted: 'text-muted-foreground',
    }[tone]
    return (
        <svg role="img" aria-label={label} width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={ink}>
            <path d={path} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={lastX} cy={lastY} r={2.25} fill="currentColor" />
        </svg>
    )
}
