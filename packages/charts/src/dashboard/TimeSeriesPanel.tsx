'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import type { LegendStat } from '../ChartLegend'
import { Chart } from '../Chart'
import type { ChartSpec, ChartTarget } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { type PanelSeries, usePanelFields, type PanelWords } from './series'
import { legendItems, panelFormat, seriesSpec, valueWriter, PANEL_CHART_PART } from './series.shared'
import type { Threshold } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

/** How a time series is drawn: lines alone, lines over a fading area, or lines over a solid area. */
export type SeriesFill = 'none' | 'gradient' | 'solid'

export interface TimeSeriesPanelProps extends ChartFrameViewProps {
    title: ReactNode
    subtitle?: ReactNode
    /** A headline figure in the head beside the title: its value, the change and what it is against. */
    figure?: PanelFigureProps
    info?: ReactNode
    actions?: ReactNode
    /** Dropdown menu items, behind the panel's more button. */
    menu?: ReactNode
    /** The time of each value, written for a reader. */
    x: readonly string[]
    series: readonly PanelSeries[]
    unit?: string
    /**
     * Places each figure is written with where `format` does not write it. The value axis never ticks
     * closer than one step of the last place, so `0` ticks a count at whole figures.
     */
    decimals?: number
    format?: (value: number) => string
    fill?: SeriesFill
    stacked?: boolean
    step?: boolean
    thresholds?: readonly Threshold[]
    /** Lines across at values, such as a target: dashed, in their color, the label and value written at the end; the axis reaches each. */
    marks?: readonly ChartTarget[]
    min?: number
    max?: number
    /** Labels every nth time on the axis; ECharts picks when omitted. */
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
 * A dashboard panel of values over time: lines, over a fading or solid area, alone or stacked,
 * with dashed threshold lines and lines across at `marks` (a target or a limit, its value written at
 * its end, the value axis reaching it), and a legend under it as a row or a table of each series' min, max,
 * mean and current value. It draws the `area` kind, or `line` without a fill and `step` for
 * steps. Keep `series` and `x` stable between renders.
 */
export function TimeSeriesPanel({
    title,
    subtitle,
    figure,
    info,
    actions,
    menu,
    x,
    series,
    unit,
    decimals,
    format,
    fill = 'gradient',
    stacked,
    step,
    thresholds,
    marks,
    min,
    max,
    labelEvery,
    legend = 'list',
    legendStats,
    span = 'half',
    bodyClassName = 'h-48',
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
}: TimeSeriesPanelProps) {
    const chartNames = useWords(PANEL_CHART_PART)
    const fieldNames = usePanelFields(words)
    const spec = useMemo<ChartSpec>(
        () => ({
            ...seriesSpec(x, series),
            fieldNames,
            ...panelFormat(unit, decimals, format),
            // Stacked areas are filled evenly, so each band reads against the one under it.
            fill: stacked === true && fill === 'gradient' ? 'solid' : fill,
            stack: stacked === true ? 'stacked' : undefined,
            steps: thresholds,
            targets: marks,
            min,
            max,
            labelEvery,
        }),
        [x, series, fieldNames, unit, decimals, format, fill, stacked, thresholds, marks, min, max, labelEvery],
    )
    const kind = step === true ? 'step' : fill === 'none' ? 'line' : 'area'
    const items = useMemo(() => legendItems(series), [series])
    const write = useMemo(() => valueWriter(unit, decimals, format), [unit, decimals, format])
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
            legendFormat={write}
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
            {(state) => <Chart kind={kind} label={typeof title === 'string' ? title : chartNames.timeSeries} {...spec} {...state} />}
        </ChartFrame>
    )
}
