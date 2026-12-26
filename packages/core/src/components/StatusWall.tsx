'use client'

import type { CSSProperties, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Chip } from './Chip'
import { Dot } from './Dot'
import { Freshness } from './Freshness'
import { Link } from './Link'
import { SERIES_HEIGHT, SERIES_WIDTH, STATUS_WALL_PART, WALL_STATUS_CSS, statusWallColumns, wallSeriesPath } from './StatusWall.shared'

export { STATUS_WALL_PART, STATUS_WALL_WORDS, WALL_STATUSES, WALL_STATUS_CSS, statusWallColumns, wallSeriesPath } from './StatusWall.shared'

/** The state of a source on the wall: it answers, it answers with problems, it does not answer, or the state is not known yet. */
export type WallStatus = 'up' | 'degraded' | 'down' | 'unknown'

export interface StatusWallWords {
    up: string
    degraded: string
    down: string
    unknown: string
}

/** The ink each status's word is written in. */
const INK: Record<WallStatus, string> = {
    up: 'text-good-ink',
    degraded: 'text-warning-ink',
    down: 'text-critical-ink',
    unknown: 'text-muted-foreground',
}

export interface StatusTileProps {
    /** The source's name. */
    name: ReactNode
    status: WallStatus
    /** A muted line above the name, such as the kind of the source. */
    caption?: ReactNode
    /** The icon before the name. */
    icon?: ReactNode
    /** The one number of the tile, such as its latency: `214`. */
    value?: ReactNode
    /** The unit of the number: `ms`. */
    unit?: ReactNode
    /** A line under the number, such as why the source is degraded. */
    detail?: ReactNode
    /**
     * The maximum number of lines of the detail, before an ellipsis cuts it. The default is 1. Use 2
     * for a detail that can wrap, such as a translated one.
     */
    detailLines?: number
    /** Values over time, such as latency, as a line along the foot of the tile in the color of the status. */
    series?: readonly number[]
    /** What the series shows, for a screen reader. Without it, the series is only a decoration. */
    seriesLabel?: string
    /** A small chip at the end of the head, such as the word Simulated. */
    flag?: ReactNode
    /** When the source last sent data, in milliseconds since the epoch. The foot shows it as an age. Without it, there is no age. */
    updatedAt?: number | null
    /** The time from which the age counts. The default is the shared clock. */
    now?: number
    /** Shows the tile as the selected one. */
    selected?: boolean
    /** Makes the full tile one button. */
    onSelect?: () => void
    /** Makes the full tile one link to the page of the source. */
    href?: string
    words?: Partial<StatusWallWords>
    className?: string
}

/**
 * One source on a status wall, for a quick look from a distance. It has its name under a muted
 * caption, its status as a word with a dot, and one large number with its unit. Below these are a
 * line of detail (more with `detailLines`) and a light line of its values over time along the foot.
 *
 * The status sets the color of the tile's edge and of a glow under it. The color is good while up,
 * warning while degraded, and critical with a slow pulse while down. While unknown, there is no
 * color and the dot is hollow. With `onSelect` or `href`, the full tile is one control, and
 * `selected` puts a ring around it.
 */
export function StatusTile({
    name,
    status,
    caption,
    icon,
    value,
    unit,
    detail,
    detailLines = 1,
    series,
    seriesLabel,
    flag,
    updatedAt,
    now,
    selected = false,
    onSelect,
    href,
    words: given,
    className,
}: StatusTileProps) {
    const words = useWords(STATUS_WALL_PART, given)
    const known = status !== 'unknown'
    const interactive = href !== undefined || onSelect !== undefined
    const Cover = href !== undefined ? Link : 'button'
    // The cover takes the pointer for the whole tile, so what is drawn over it lets the pointer through.
    const through = interactive && 'pointer-events-none'
    const line = series === undefined ? '' : wallSeriesPath(series)
    return (
        <article
            data-slot="status-tile"
            data-status={status}
            data-selected={selected || undefined}
            style={{ '--wall-tone': WALL_STATUS_CSS[status] } as CSSProperties}
            className={cn(
                'relative flex min-w-0 flex-col gap-2 rounded-surface border bg-card p-3 text-card-foreground transition-colors',
                known ? 'shadow-[inset_0_2px_0_var(--wall-tone)]' : 'border-dashed',
                selected
                    ? 'border-primary ring-1 ring-primary'
                    : known
                      ? 'border-[color-mix(in_oklab,var(--wall-tone)_45%,var(--border))]'
                      : 'border-border-strong',
                interactive && 'hover:bg-hover',
                className,
            )}
        >
            {known && (
                <span
                    aria-hidden
                    data-slot="status-tile-glow"
                    style={{
                        background: `linear-gradient(to bottom, color-mix(in oklab, var(--wall-tone) ${status === 'up' ? '10' : '18'}%, transparent), transparent)`,
                    }}
                    className={cn(
                        'pointer-events-none absolute inset-x-0 top-0 h-16 rounded-t-[inherit]',
                        status === 'down' && 'animate-live',
                    )}
                />
            )}
            {interactive && (
                <Cover
                    {...(href !== undefined ? { href } : { type: 'button' as const, onClick: onSelect, 'aria-pressed': selected })}
                    data-slot="status-tile-cover"
                    className="absolute inset-0 z-0 cursor-pointer rounded-surface outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                >
                    <span className="sr-only">
                        {typeof name === 'string' ? name : null} {words[status]}
                    </span>
                </Cover>
            )}
            <div data-slot="status-tile-head" className={cn(through, 'relative flex min-w-0 flex-col gap-0.5')}>
                {(caption !== undefined || flag !== undefined) && (
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{caption}</span>
                        {flag !== undefined && (
                            <Chip tone="outline" className="shrink-0">
                                {flag}
                            </Chip>
                        )}
                    </div>
                )}
                <span className="flex min-w-0 items-center gap-1.5 text-label [&_svg:not([class*='size-'])]:size-4">
                    {icon}
                    <span className="truncate">{name}</span>
                </span>
            </div>
            <div
                data-slot="status-tile-status"
                className={cn(through, 'relative flex min-w-0 items-center gap-1.5 text-label', INK[status])}
            >
                <Dot color={WALL_STATUS_CSS[status]} size="lg" outline={!known} className={cn(status === 'down' && 'animate-live')} />
                <span className="truncate">{words[status]}</span>
            </div>
            {(value !== undefined || unit !== undefined) && (
                <div data-slot="status-tile-figure" className={cn(through, 'relative flex min-w-0 items-baseline gap-1.5')}>
                    {value !== undefined && <span className="truncate text-statistic tabular-nums">{value}</span>}
                    {unit !== undefined && <span className="text-sm text-muted-foreground">{unit}</span>}
                </div>
            )}
            {detail !== undefined && (
                <span
                    data-slot="status-tile-detail"
                    style={detailLines > 1 ? ({ '--detail-lines': detailLines } as CSSProperties) : undefined}
                    className={cn(
                        through,
                        'relative text-help text-muted-foreground',
                        detailLines > 1 ? 'line-clamp-(--detail-lines) wrap-break-word' : 'truncate',
                    )}
                >
                    {detail}
                </span>
            )}
            {updatedAt !== undefined && (
                <div data-slot="status-tile-foot" className={cn(through, 'relative mt-auto flex min-w-0 justify-end')}>
                    <Freshness at={updatedAt} now={now} />
                </div>
            )}
            {line !== '' && (
                <div
                    data-slot="status-tile-series"
                    style={{ color: 'var(--wall-tone)' }}
                    className={cn(
                        through,
                        'relative -mx-3 -mb-3 h-8 shrink-0 overflow-hidden rounded-b-[inherit]',
                        updatedAt === undefined && 'mt-auto',
                    )}
                >
                    <svg
                        {...(seriesLabel === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': seriesLabel })}
                        viewBox={`0 0 ${String(SERIES_WIDTH)} ${String(SERIES_HEIGHT)}`}
                        preserveAspectRatio="none"
                        className="block size-full"
                    >
                        <path
                            d={`${line} L${String(SERIES_WIDTH)} ${String(SERIES_HEIGHT)} L0 ${String(SERIES_HEIGHT)} Z`}
                            fill="currentColor"
                            fillOpacity={0.12}
                        />
                        <path
                            d={line}
                            fill="none"
                            stroke="currentColor"
                            strokeOpacity={0.7}
                            strokeWidth={1.5}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                        />
                    </svg>
                </div>
            )}
        </article>
    )
}

/** The narrowest a tile gets before the wall drops one from the row. */
const TILE = { sm: '10rem', md: '14rem', lg: '18rem' } as const

export interface StatusWallProps {
    /** The tiles. */
    children: ReactNode
    /** The content of the wall, for a screen reader. */
    label: string
    /** The minimum width of a tile: 10rem (`sm`), 14rem (`md`, the default) or 18rem (`lg`). */
    tile?: keyof typeof TILE
    /** Lets the tiles share the full row, so that a few tiles in a wide space leave no empty columns at the end. */
    fill?: boolean
    /**
     * The maximum number of tiles in a row. Each tile has at least its share of the row, and there
     * are fewer tiles where the space is narrow.
     */
    columns?: number
    className?: string
}

/**
 * A wall of status tiles, with as many in a row as fit at the minimum width of a tile (`columns` at
 * most). Each tile is as wide as its share of the row and as tall as the tallest tile beside it. The
 * tiles wrap onto more rows, down to one column in a narrow space, and never scroll sideways. If a
 * row has space for more tiles than there are, it keeps their places empty at its end. With `fill`,
 * the tiles share the full row.
 */
export function StatusWall({ children, label, tile = 'md', fill = false, columns, className }: StatusWallProps) {
    return (
        <div
            role="group"
            aria-label={label}
            data-slot="status-wall"
            style={{ gridTemplateColumns: statusWallColumns(TILE[tile], fill, columns) }}
            className={cn('grid min-w-0 gap-3 [:where(&>*)]:min-w-0', className)}
        >
            {children}
        </div>
    )
}
