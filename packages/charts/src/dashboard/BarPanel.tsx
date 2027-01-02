'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import type { LegendStat } from '../ChartLegend'
import { Chart, type ChartPress } from '../Chart'
import type { ChartSpec } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { type PanelSeries, usePanelFields, type PanelWords } from './series'
import { legendItems, panelFormat, seriesSpec, valueWriter, PANEL_CHART_PART } from './series.shared'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

export interface BarPanelProps extends ChartFrameViewProps {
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
    series: readonly PanelSeries[]
    unit?: string
    /**
     * The decimal places of each figure, when there is no `format`. The ticks of the value axis are never closer than
     * one step of the last place. Thus `0` gives a count ticks at whole figures only.
     */
    decimals?: number
    format?: (value: number) => string
    /** Stacks the series. `percent` stacks the share of each series in the total of its category, up to 100%. */
    stacked?: boolean | 'percent'
    horizontal?: boolean
    gap?: 'tight' | 'normal'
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
     * Whether the panel is in its window, when the app controls it with `onExpandedChange`. For example, the app's own
     * menu can open it.
     */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    /** The words of the frame, and the column heads of its data view. */
    words?: Partial<ChartFrameWords & PanelWords>
    className?: string
}

/**
 * A dashboard panel of bars, with one or more series for each category. The bars are side by side or stacked, vertical
 * or horizontal, or show the shares of the total of each category. A tight gap draws the tall bars of a histogram,
 * which almost touch. Keep `series` and `x` stable between renders.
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
    onPress,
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
            {(state) => (
                <Chart kind="bar" label={typeof title === 'string' ? title : chartNames.bar} {...spec} {...state} onPress={onPress} />
            )}
        </ChartFrame>
    )
}
