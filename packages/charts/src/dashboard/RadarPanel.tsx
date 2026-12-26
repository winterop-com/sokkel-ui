'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import { Chart } from '../Chart'
import type { ChartSpec } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { type PanelSeries, usePanelFields, type PanelWords } from './series'
import { legendItems, panelFormat, seriesSpec, PANEL_CHART_PART } from './series.shared'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

/** One spoke of a radar chart: the name of its measure and the value at its outer end. */
export interface RadarSpoke {
    name: string
    max: number
}

export interface RadarPanelProps extends ChartFrameViewProps {
    title: ReactNode
    subtitle?: ReactNode
    /** A main figure in the head beside the title: its value, the change and what the change is compared with. */
    figure?: PanelFigureProps
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    spokes: readonly RadarSpoke[]
    series: readonly PanelSeries[]
    unit?: string
    decimals?: number
    format?: (value: number) => string
    shape?: 'polygon' | 'circle'
    fill?: boolean
    rings?: number
    legend?: 'list' | 'none'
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
 * A dashboard panel that compares a few items on more than one measure. Each measure has one spoke
 * with its own scale, and each item has one polygon with a faint fill. A dashed series is only an
 * outline, for a reference such as a target. Keep `spokes` and `series` stable between renders.
 */
export function RadarPanel({
    title,
    subtitle,
    figure,
    info,
    actions,
    menu,
    spokes,
    series,
    unit,
    decimals,
    format,
    shape,
    fill,
    rings,
    legend = series.length > 1 ? 'list' : 'none',
    span = 'third',
    bodyClassName = 'h-64',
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
}: RadarPanelProps) {
    const chartNames = useWords(PANEL_CHART_PART)
    const fieldNames = usePanelFields(words)
    const spec = useMemo<ChartSpec>(
        () => ({
            ...seriesSpec(
                spokes.map((spoke) => spoke.name),
                series,
            ),
            fieldNames,
            ...panelFormat(unit, decimals, format),
            rims: Object.fromEntries(spokes.map((spoke) => [spoke.name, spoke.max])),
            round: shape === 'circle',
            levels: rings,
            fill: fill === false ? 'none' : undefined,
        }),
        [spokes, series, fieldNames, unit, decimals, format, shape, fill, rings],
    )
    const items = useMemo(() => legendItems(series).map((item) => ({ ...item, values: undefined })), [series])
    return (
        <ChartFrame
            title={title}
            subtitle={subtitle}
            figure={figure}
            info={info}
            actions={actions}
            menu={menu}
            legend={legend === 'none' ? undefined : items}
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
            {(state) => <Chart kind="radar" label={typeof title === 'string' ? title : chartNames.radar} {...spec} {...state} />}
        </ChartFrame>
    )
}
