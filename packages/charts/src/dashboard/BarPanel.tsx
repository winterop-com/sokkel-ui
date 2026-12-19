'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import type { LegendStat } from '../ChartLegend'
import { Chart } from '../Chart'
import type { ChartSpec } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { type PanelSeries, usePanelFields, type PanelWords } from './series'
import { legendItems, panelFormat, seriesSpec, valueWriter, PANEL_CHART_PART } from './series.shared'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

export interface BarPanelProps extends ChartFrameViewProps {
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
    series: readonly PanelSeries[]
    unit?: string
    /**
     * Places each figure is written with where `format` does not write it. The value axis never ticks
     * closer than one step of the last place, so `0` ticks a count at whole figures.
     */
    decimals?: number
    format?: (value: number) => string
    /** Stacks the series; `percent` stacks each category's share of its total, to 100%. */
    stacked?: boolean | 'percent'
    horizontal?: boolean
    gap?: 'tight' | 'normal'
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
 * A dashboard panel of bars: one or more series per category, side by side or stacked, upright or
 * lying down, or as each category's share of its total. A tight gap draws a histogram's tall touching bars. Keep `series` and `x` stable
 * between renders.
 */
export function BarPanel({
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
    stacked,
    horizontal,
    gap,
    labelEvery,
    legend = series.length > 1 ? 'list' : 'none',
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
}: BarPanelProps) {
    const chartNames = useWords(PANEL_CHART_PART)
    const fieldNames = usePanelFields(words)
    const spec = useMemo<ChartSpec>(
        () => ({
            ...seriesSpec(x, series),
            fieldNames,
            ...panelFormat(unit, decimals, format),
            stack: stacked === 'percent' ? 'percent' : stacked === true ? 'stacked' : undefined,
            horizontal,
            gap,
            labelEvery,
        }),
        [x, series, fieldNames, unit, decimals, format, stacked, horizontal, gap, labelEvery],
    )
    const items = useMemo(() => legendItems(series), [series])
    const write = useMemo(
        () => (stacked === 'percent' ? undefined : valueWriter(unit, decimals, format)),
        [stacked, unit, decimals, format],
    )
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
            {(state) => <Chart kind="bar" label={typeof title === 'string' ? title : chartNames.bar} {...spec} {...state} />}
        </ChartFrame>
    )
}
