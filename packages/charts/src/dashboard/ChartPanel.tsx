'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { Chart, useSpec, type ChartPress } from '../Chart'
import { chartLegend } from '../chart-legend.shared'
import { ChartFrame, type ChartFrameViewProps, type ChartFrameWords } from '../ChartFrame'
import type { LegendStat } from '../ChartLegend'
import type { ChartKind, ChartSpec } from '../kinds'
import { written } from '../kinds/spec'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { PANEL_CHART_PART } from './series.shared'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

export type ChartPanelProps = ChartSpec & {
    kind: ChartKind
    /** What the chart shows, for a screen reader. The default is the title. */
    label?: string
    title: ReactNode
    subtitle?: ReactNode
    /** A main figure in the head beside the title: its value, the change and what the change is compared with. */
    figure?: PanelFigureProps
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    /**
     * Called with the category that the user presses, with the pointer or with the keys. See
     * `Chart`.
     */
    onPress?: (press: ChartPress) => void
    legend?: 'list' | 'table' | 'none'
    legendStats?: readonly LegendStat[]
    span?: PanelSpan
    bodyClassName?: string
    loading?: boolean
    empty?: boolean
    /**
     * The failed and stale states: a failed query with its raw message and Retry, and old figures.
     * See `PanelStateProps`.
     */
    error?: boolean | string
    technical?: string
    onRetry?: () => void
    stale?: boolean | string
    file?: string
    /** The expanded panel also fills the screen, as with `fullscreen` of `WindowedPane`. */
    fullscreen?: boolean
    /**
     * Whether the panel is in its window, when the app controls it with `onExpandedChange`. For
     * example, the app's own menu can open it.
     */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    /** The words of the frame. The words of the chart are in `words` of the spec. */
    frameWords?: Partial<ChartFrameWords>
    className?: string
} & ChartFrameViewProps

/**
 * A dashboard panel of a `Chart` drawn from rows, for the charts that the other panels do not draw.
 * Examples are a ring of shares, a cloud of points, or any other kind that is best for the rows.
 * `kind` and the fields of the spec set the chart, as for `Chart`. The legend lists the entries of
 * the kind, and hides or highlights them. Keep `rows` stable between renders.
 */
export function ChartPanel({
    kind,
    label,
    title,
    subtitle,
    figure,
    info,
    actions,
    menu,
    onPress,
    legend = 'list',
    legendStats,
    span = 'half',
    bodyClassName = 'h-48',
    loading,
    empty,
    error,
    technical,
    onRetry,
    stale,
    file,
    fullscreen,
    expanded,
    onExpandedChange,
    frameWords,
    data,
    defaultView,
    view,
    onViewChange,
    className,
    ...rest
}: ChartPanelProps) {
    const chartNames = useWords(PANEL_CHART_PART)
    const spec = useSpec(rest)
    const items = useMemo(() => (legend === 'none' ? undefined : chartLegend(kind, spec)), [legend, kind, spec])
    const write = useMemo(() => (figure: number) => written(spec, figure), [spec])
    return (
        <ChartFrame
            title={title}
            subtitle={subtitle}
            figure={figure}
            info={info}
            actions={actions}
            menu={menu}
            legend={items}
            legendMode={legend === 'table' ? 'table' : 'list'}
            legendStats={legendStats}
            legendFormat={write}
            file={file}
            fullscreen={fullscreen}
            expanded={expanded}
            onExpandedChange={onExpandedChange}
            loading={loading}
            empty={empty}
            error={error}
            technical={technical}
            onRetry={onRetry}
            stale={stale}
            bodyClassName={bodyClassName}
            words={frameWords}
            data={data}
            defaultView={defaultView}
            view={view}
            onViewChange={onViewChange}
            className={cn(SPAN[span], className)}
        >
            {(state) => (
                <Chart
                    kind={kind}
                    label={label ?? (typeof title === 'string' ? title : chartNames.chart)}
                    {...spec}
                    {...state}
                    onPress={onPress}
                />
            )}
        </ChartFrame>
    )
}
