'use client'

import { useMemo, type ReactNode } from 'react'

import { useIsMobile } from '@winterop-com/sokkel-ui/hooks/use-mobile'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { ChartFrame, type ChartFrameWords } from '../ChartFrame'
import { Chart } from '../Chart'
import type { ChartSpec } from '../kinds'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { FIGURE, panelFormat, PANEL_CHART_PART } from './series.shared'
import type { Threshold } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

export interface GaugePanelProps {
    title: ReactNode
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    value: number | null
    min?: number
    max?: number
    thresholds?: readonly Threshold[]
    /** The color token of the arc when there are no thresholds. */
    color?: string
    unit?: string
    decimals?: number
    format?: (value: number) => string
    /** A word below the value, such as the name of the measure. */
    label?: string
    span?: PanelSpan
    /** The box of the dial. The default is `h-32`, and `h-28` on a phone. */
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
    file?: string
    /** The expanded panel also fills the screen, as with `fullscreen` of `WindowedPane`. */
    fullscreen?: boolean
    /**
     * Whether the panel is in its window, when the app controls it with `onExpandedChange`. For
     * example, the app's own menu can open it.
     */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    words?: Partial<ChartFrameWords>
    className?: string
}

/**
 * A dashboard panel of one reading on an arc from `min` to `max`. The thresholds set the color of the
 * arc, and also show as a thin band outside it.
 *
 * On a phone, gauges are two in a row of a `DashboardGrid`, for every span except `full`. Each one
 * has a shorter body and a smaller figure, so that a group of readings stays visible together.
 */
export function GaugePanel({
    title,
    info,
    actions,
    menu,
    value,
    min,
    max,
    thresholds,
    color = 'chart-2',
    unit,
    decimals,
    format,
    label,
    span = 'sixth',
    bodyClassName,
    loading,
    error,
    technical,
    onRetry,
    stale,
    file,
    fullscreen,
    expanded,
    onExpandedChange,
    words,
    className,
}: GaugePanelProps) {
    const chartNames = useWords(PANEL_CHART_PART)
    const phone = useIsMobile()
    const spec = useMemo<ChartSpec>(
        () => ({
            rows: [{ [FIGURE]: value }],
            y: FIGURE,
            ...panelFormat(unit, decimals, format),
            min,
            max,
            steps: thresholds,
            colors: { [FIGURE]: color },
            total: label,
            small: phone,
        }),
        [value, min, max, thresholds, color, unit, decimals, format, label, phone],
    )
    return (
        <ChartFrame
            title={title}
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
            bodyClassName={cn('h-32 max-md:h-28', bodyClassName)}
            words={words}
            className={cn(SPAN[span], span !== 'full' && '@max-2xl/dashboard:col-span-6', className)}
        >
            {(state) => <Chart kind="gauge" label={typeof title === 'string' ? title : chartNames.gauge} {...spec} {...state} />}
        </ChartFrame>
    )
}
