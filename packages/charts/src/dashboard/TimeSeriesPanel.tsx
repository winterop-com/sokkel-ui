'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import type { LegendStat } from '../ChartLegend'
import { Chart, type ChartPress } from '../Chart'
import type { ChartSpec, ChartTarget } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { type PanelSeries, usePanelFields, type PanelWords } from './series'
import { legendItems, panelFormat, seriesSpec, valueWriter, PANEL_CHART_PART } from './series.shared'
import type { Threshold } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

/** The look of a time series: lines only, lines above an area that fades, or lines above a solid area. */
export type SeriesFill = 'none' | 'gradient' | 'solid'

export interface TimeSeriesPanelProps extends ChartFrameViewProps {
    title: ReactNode
    subtitle?: ReactNode
    /** A main figure in the head beside the title: its value, the change and what the change is compared with. */
    figure?: PanelFigureProps
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    /** The time of each value, as text for a reader. */
    x: readonly string[]
    series: readonly PanelSeries[]
    unit?: string
    /**
     * The decimal places of each figure, when there is no `format`. The ticks of the value axis are never
     * closer than one step of the last place. Thus `0` gives a count ticks at whole figures only.
     */
    decimals?: number
    format?: (value: number) => string
    fill?: SeriesFill
    stacked?: boolean
    step?: boolean
    thresholds?: readonly Threshold[]
    /**
     * Horizontal lines at values, such as a target. Each line is dashed, in its own color, with its label
     * and value at the end. The value axis always includes these values.
     */
    marks?: readonly ChartTarget[]
    min?: number
    max?: number
    /** Labels every nth time on the axis. Without it, ECharts chooses. */
    labelEvery?: number
    /** Called with the category that the user presses, with the pointer or with the keys. See `Chart`. */
    onPress?: (press: ChartPress) => void
    legend?: 'list' | 'table' | 'none'
    legendStats?: readonly LegendStat[]
    span?: PanelSpan
    bodyClassName?: string
    loading?: boolean
    /** The failed and stale states: a failed query with its raw message and Retry, and old figures. See `PanelStateProps`. */
    error?: boolean | string
    technical?: string
    onRetry?: () => void
    stale?: boolean | string
    empty?: boolean
    file?: string
    /** The expanded panel also fills the screen, as with `fullscreen` of `WindowedPane`. */
    fullscreen?: boolean
    /**
     * Whether the panel is in its window, when the app controls it with `onExpandedChange`. For example,
     * the app's own menu can open it.
     */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    /** The words of the frame, and the column heads of its data view. */
    words?: Partial<ChartFrameWords & PanelWords>
    className?: string
}

/**
 * A dashboard panel of values over time, as lines. The lines can have a fading or solid area below them,
 * and can be stacked. Thresholds are dashed lines. `marks` adds horizontal lines, such as a target or a
 * limit, with the value at the end, and the value axis always includes them. The legend below the chart is
 * a row, or a table with the min, max, mean and current value of each series.
 *
 * The panel draws the `area` kind, or `line` without a fill and `step` for steps. Keep `series` and `x`
 * stable between renders.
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
    onPress,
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
            {(state) => (
                <Chart
                    kind={kind}
                    label={typeof title === 'string' ? title : chartNames.timeSeries}
                    {...spec}
                    {...state}
                    onPress={onPress}
                />
            )}
        </ChartFrame>
    )
}
