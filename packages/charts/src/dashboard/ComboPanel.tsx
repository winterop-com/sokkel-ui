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

/** One series of a combined chart: bars or a line, on the left axis or the right axis. */
export interface ComboSeries extends PanelSeries {
    kind: 'bar' | 'line'
    /** The axis of the series. The default is the left one. */
    axis?: 'left' | 'right'
}

/** One value axis of a combined chart: its name, the unit for its labels and its tooltip, and its range. */
export interface ComboAxis {
    name?: string
    unit?: string
    /**
     * The decimal places of each figure, when there is no `format`. The ticks of the value axis are
     * never closer than one step of the last place. Thus `0` gives a count ticks at whole figures
     * only.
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
    /** A main figure in the head beside the title: its value, the change and what the change is compared with. */
    figure?: PanelFigureProps
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    /** The categories, as text for a reader. */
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
    /**
     * The failed and stale states: a failed query with its raw message and Retry, and old figures.
     * See `PanelStateProps`.
     */
    error?: boolean | string
    technical?: string
    onRetry?: () => void
    stale?: boolean | string
    empty?: boolean
    file?: string
    /** The expanded panel also fills the screen, as with `fullscreen` of `WindowedPane`. */
    fullscreen?: boolean
    /**
     * Whether the panel is in its window, when the app controls it with `onExpandedChange`. For
     * example, the app's own menu can open it.
     */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    /** The words of the frame, and the column heads of its data view. */
    words?: Partial<ChartFrameWords & PanelWords>
    className?: string
}

/**
 * A dashboard panel of bars and lines for the same categories, such as a weekly count in bars and a
 * rate in a line. A series on the right axis has a separate axis there, with its ticks on the grid
 * lines of the left axis. In the tooltip, the value of each series has the unit of its own axis. Keep
 * `series` and `x` stable between renders.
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
