'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import { Chart } from '../Chart'
import type { ChartSpec } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { usePanelFields, type PanelWords } from './series'
import { CATEGORY, FIGURE, heatmapRows, panelFormat, SERIES, PANEL_CHART_PART } from './series.shared'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

/** One cell of a heatmap: the x index, the y index and its value. */
export type HeatCell = readonly [x: number, y: number, value: number]

export interface HeatmapPanelProps extends ChartFrameViewProps {
    title: ReactNode
    subtitle?: ReactNode
    /** A main figure in the head beside the title: its value, the change and what the change is compared with. */
    figure?: PanelFigureProps
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    x: readonly string[]
    y: readonly string[]
    /**
     * The place of the first entry of `y`: at the bottom, as on a value axis, or at the top, as in
     * a table (Monday above Tuesday).
     */
    firstRow?: 'bottom' | 'top'
    cells: readonly HeatCell[]
    unit?: string
    decimals?: number
    format?: (value: number) => string
    scale?: string | readonly string[]
    labelEvery?: number
    showScale?: boolean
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
 * A dashboard panel of a heatmap: a value for each pair of x and y categories, such as runs for
 * each hour and duration. The shades go from the color of the card to `scale`, and the scale shows
 * beside the grid. `scale` names one token, or a list of tokens for the steps of the scale. Keep
 * `cells` stable between renders.
 */
export function HeatmapPanel({
    title,
    subtitle,
    figure,
    info,
    actions,
    menu,
    x,
    y,
    firstRow = 'bottom',
    cells,
    unit,
    decimals,
    format,
    scale = 'warning',
    labelEvery,
    showScale = true,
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
}: HeatmapPanelProps) {
    const chartNames = useWords(PANEL_CHART_PART)
    const fieldNames = usePanelFields(words)
    const spec = useMemo<ChartSpec>(
        () => ({
            rows: heatmapRows(x, y, cells),
            x: CATEGORY,
            y: FIGURE,
            series: SERIES,
            order: x,
            // The chart draws the first of seriesOrder at the top.
            seriesOrder: firstRow === 'top' ? y : [...y].reverse(),
            fieldNames,
            ...panelFormat(unit, decimals, format),
            min: 0,
            scale,
            labelEvery,
            showScale,
        }),
        [x, y, firstRow, cells, fieldNames, unit, decimals, format, scale, labelEvery, showScale],
    )
    return (
        <ChartFrame
            title={title}
            subtitle={subtitle}
            figure={figure}
            info={info}
            actions={actions}
            menu={menu}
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
            {(state) => <Chart kind="heatmap" label={typeof title === 'string' ? title : chartNames.heatmap} {...spec} {...state} />}
        </ChartFrame>
    )
}
