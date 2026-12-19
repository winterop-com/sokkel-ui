'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import type { LegendStat } from '../ChartLegend'
import { Chart } from '../Chart'
import type { ChartAxis, ChartSpec } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { type PanelSeries, usePanelFields, type PanelWords } from './series'
import { legendItems, minStepOf, seriesSpec, PANEL_CHART_PART } from './series.shared'
import { formatValue } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

/** One series of a combined chart: bars or a line, measured on the left axis or the right one. */
export interface ComboSeries extends PanelSeries {
    kind: 'bar' | 'line'
    /** The axis the series is measured on; the left one when omitted. */
    axis?: 'left' | 'right'
}

/** One value axis of a combined chart: its name, the unit its labels and tooltip carry, and its range. */
export interface ComboAxis {
    name?: string
    unit?: string
    /**
     * Places each figure is written with where `format` does not write it. The value axis never ticks
     * closer than one step of the last place, so `0` ticks a count at whole figures.
     */
    decimals?: number
    format?: (value: number) => string
    min?: number
    max?: number
}

/**
 * A combined chart's axis as the dual kind reads it, its figures written to its decimals with its
 * unit after, its ticks never closer than one step of the last place written.
 */
function comboAxis(axis: ComboAxis = {}): ChartAxis {
    const format = axis.format ?? ((value: number) => `${formatValue(value, axis.decimals)}${axis.unit ?? ''}`)
    return { name: axis.name, unit: axis.unit ?? '', format, minStep: minStepOf(axis.decimals), min: axis.min, max: axis.max }
}

export interface ComboPanelProps extends ChartFrameViewProps {
    title: ReactNode
    subtitle?: ReactNode
    /** A headline figure in the head beside the title: its value, the change and what it is against. */
    figure?: PanelFigureProps
    info?: ReactNode
    actions?: ReactNode
    /** Dropdown menu items, behind the panel's more button. */
    menu?: ReactNode
    /** The categories, written for a reader. */
    x: readonly string[]
    series: readonly ComboSeries[]
    left?: ComboAxis
    right?: ComboAxis
    stacked?: boolean
    labelEvery?: number
    legend?: 'list' | 'table' | 'none'
    legendStats?: readonly LegendStat[]
    span?: PanelSpan
    bodyClassName?: string
    loading?: boolean
    /** A failed query, its raw message, Retry, and figures kept but behind; see `PanelStateProps`. */
    error?: boolean | string
    technical?: string
    onRetry?: () => void
    stale?: boolean | string
    empty?: boolean
    file?: string
    /** Expanding also takes the screen, as `WindowedPane`'s `fullscreen` does. */
    fullscreen?: boolean
    /** Whether the panel is in its window, held from outside with `onExpandedChange`, as when the app's own menu opens it. */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    /** The frame's words, and the heads of its data view's columns. */
    words?: Partial<ChartFrameWords & PanelWords>
    className?: string
}

/**
 * A dashboard panel of bars and lines over the same categories, such as a count per week in bars
 * and a rate in a line. A series measured on the right axis gets an axis of its own there, its
 * ticks lined up with the left axis' grid; each series' tooltip value carries its own axis' unit.
 * Keep `series` and `x` stable between renders.
 */
export function ComboPanel({
    title,
    subtitle,
    figure,
    info,
    actions,
    menu,
    x,
    series,
    left,
    right,
    stacked,
    labelEvery,
    legend = 'list',
    legendStats,
    span = 'half',
    bodyClassName = 'h-56',
    loading,
    error,
    technical,
    onRetry,
    stale,
    empty,
    file,
    fullscreen,
    expanded,
    onExpandedChange,
    words,
    data,
    defaultView,
    view,
    onViewChange,
    className,
}: ComboPanelProps) {
    const chartNames = useWords(PANEL_CHART_PART)
    const fieldNames = usePanelFields(words)
    const spec = useMemo<ChartSpec>(
        () => ({
            ...seriesSpec(x, series),
            fieldNames,
            layers: Object.fromEntries(series.map((entry) => [entry.name, { mark: entry.kind, axis: entry.axis ?? 'left' }])),
            axes: { left: comboAxis(left), right: comboAxis(right) },
            stack: stacked === true ? 'stacked' : undefined,
            labelEvery,
        }),
        [x, series, fieldNames, left, right, stacked, labelEvery],
    )
    const items = useMemo(() => legendItems(series), [series])
    return (
        <ChartFrame
            title={title}
            subtitle={subtitle}
            figure={figure}
            info={info}
            actions={actions}
            menu={menu}
            legend={legend === 'none' ? undefined : items}
            legendMode={legend === 'table' ? 'table' : 'list'}
            legendStats={legendStats}
            file={file}
            fullscreen={fullscreen}
            expanded={expanded}
            onExpandedChange={onExpandedChange}
            loading={loading}
            error={error}
            technical={technical}
            onRetry={onRetry}
            stale={stale}
            empty={empty}
            bodyClassName={bodyClassName}
            words={words}
            data={data}
            defaultView={defaultView}
            view={view}
            onViewChange={onViewChange}
            className={cn(SPAN[span], className)}
        >
            {(state) => <Chart kind="dual" label={typeof title === 'string' ? title : chartNames.combo} {...spec} {...state} />}
        </ChartFrame>
    )
}
