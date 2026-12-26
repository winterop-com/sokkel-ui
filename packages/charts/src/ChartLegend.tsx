'use client'

import { Suspense, lazy, useMemo } from 'react'

import type { DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useLocale, useWords } from '@winterop-com/sokkel-ui/lib/words'
import { useLegendEntries, type LegendEntries } from './chart-legend'
import { CHART_LEGEND_PART, legendStats } from './ChartLegend.shared'

export { CHART_LEGEND_PART, CHART_LEGEND_WORDS, legendStats } from './ChartLegend.shared'

// The table mode's table loads the first time a legend is drawn as one, so a list carries none of it.
const LegendTable = lazy(() => import('./legend-table').then((module) => ({ default: module.LegendTable })))

/** One series in a legend. `key` is the name of the series in the chart. */
export interface LegendItem {
    key: string
    label: string
    /** A CSS color, such as `var(--chart-2)`. */
    color: string
    /** A value beside the label in list mode. */
    value?: string
    /** The values of the series, for the figures of table mode. */
    values?: readonly (number | null | undefined)[]
}

/** A figure that the legend table calculates from the values of each series. */
export type LegendStat = 'min' | 'max' | 'avg' | 'current'

export interface LegendWords {
    series: string
    min: string
    max: string
    avg: string
    current: string
}

/** A legend's figure in a locale: two decimals below ten, one above. */
const figureFormat = (locale: string) => (value: number) =>
    value.toLocaleString(locale, { maximumFractionDigits: Math.abs(value) < 10 ? 2 : 1 })

function Swatch({ color, off }: { color: string; off: boolean }) {
    return (
        <span
            aria-hidden
            className={cn('size-2.5 shrink-0 rounded-mini', off && 'bg-transparent ring-1 ring-current ring-inset')}
            style={off ? undefined : { background: color }}
        />
    )
}

const ITEM =
    'outline-none focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-solid focus-visible:outline-ring'

export interface ChartLegendProps {
    /**
     * The entries, or the legend of a kind and spec that `chartLegend` names. That legend shows after
     * the legend of its kind loads.
     */
    items: LegendEntries
    hidden?: ReadonlySet<string>
    onToggle?: (key: string) => void
    onHover?: (key: string | null) => void
    mode?: 'list' | 'table'
    /** The figures in table mode, in order. */
    stats?: readonly LegendStat[]
    format?: (value: number) => string
    /**
     * Shows the figure of each entry beside its label in list mode, for an entry without its own
     * `value`. `format` writes the figure. It is the figure of a slice, a stage or a ring, or the
     * last figure of an entry that has more than one.
     */
    figures?: boolean
    words?: Partial<LegendWords>
    className?: string
}

/**
 * The legend for a chart, beside the chart and not inside it. It has a swatch and a label for each
 * series. A click or Enter hides or shows the series, and hover or focus highlights it.
 *
 * In table mode, each series is a row of a `DataTable` with its min, max, mean and current value,
 * calculated from `values`. The table loads the first time a legend shows in table mode. In list
 * mode, `figures` shows the figure of each entry beside its label. Below `md`, each toggle in list
 * mode has the height of a touch target.
 */
export function ChartLegend({
    items: entries,
    hidden = EMPTY,
    onToggle,
    onHover,
    mode = 'list',
    stats = ['min', 'max', 'avg', 'current'],
    format: givenFormat,
    figures = false,
    words: given,
    className,
}: ChartLegendProps) {
    const words = useWords(CHART_LEGEND_PART, given)
    const locale = useLocale()
    const format = useMemo(() => givenFormat ?? figureFormat(locale), [givenFormat, locale])
    const items = useLegendEntries(entries) ?? NONE
    const handlers = (key: string, off: boolean) => ({
        onClick: () => onToggle?.(key),
        onMouseEnter: () => onHover?.(off ? null : key),
        onFocus: () => onHover?.(off ? null : key),
        onBlur: () => onHover?.(null),
    })
    if (mode === 'table') {
        const columns: DataColumn<LegendItem>[] = [
            {
                id: 'series',
                header: words.series,
                width: 'minmax(8rem,1fr)',
                cell: (item) => {
                    const off = hidden.has(item.key)
                    return (
                        <button
                            type="button"
                            aria-pressed={!off}
                            {...handlers(item.key, off)}
                            className={cn(
                                'flex w-full min-w-0 items-center gap-1.5 rounded-sm text-left',
                                ITEM,
                                off && 'text-muted-foreground',
                            )}
                        >
                            <Swatch color={item.color} off={off} />
                            <span className={cn('truncate', off && 'line-through')}>{item.label}</span>
                        </button>
                    )
                },
            },
            ...stats.map((stat): DataColumn<LegendItem> => ({
                id: stat,
                header: words[stat],
                width: 'minmax(4rem,auto)',
                align: 'end',
                cell: (item) => {
                    const value = legendStats(item.values ?? [])[stat]
                    return (
                        <span className={cn('font-mono', hidden.has(item.key) && 'text-muted-foreground')}>
                            {value === null ? '—' : format(value)}
                        </span>
                    )
                },
            })),
        ]
        return (
            <div className={cn('flex min-h-0 min-w-0 flex-col', className)} onMouseLeave={() => onHover?.(null)}>
                <Suspense fallback={null}>
                    <LegendTable
                        columns={columns}
                        rows={items}
                        rowKey={(item) => item.key}
                        variant="list"
                        framed={false}
                        stackBelow={false}
                        resizable={false}
                    />
                </Suspense>
            </div>
        )
    }
    return (
        <ul className={cn('flex flex-wrap items-center gap-x-1 gap-y-0.5', className)} onMouseLeave={() => onHover?.(null)}>
            {items.map((item) => {
                const off = hidden.has(item.key)
                const value = item.value ?? (figures ? figureOf(item, format) : undefined)
                return (
                    <li key={item.key}>
                        <button
                            type="button"
                            aria-pressed={!off}
                            {...handlers(item.key, off)}
                            className={cn(
                                'inline-flex h-6 items-center gap-1.5 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-hover hover:text-foreground max-md:h-finger',
                                ITEM,
                                off && 'opacity-disabled',
                            )}
                        >
                            <Swatch color={item.color} off={off} />
                            <span className={cn(off && 'line-through')}>{item.label}</span>
                            {value !== undefined && <span className="font-mono text-foreground tabular-nums">{value}</span>}
                        </button>
                    </li>
                )
            })}
        </ul>
    )
}

const EMPTY: ReadonlySet<string> = new Set()

const NONE: readonly LegendItem[] = []

/** An entry's figure as `format` writes it: its last, or undefined where it has none. */
function figureOf(item: LegendItem, format: (value: number) => string): string | undefined {
    const value = legendStats(item.values ?? []).current
    return value === null ? undefined : format(value)
}
