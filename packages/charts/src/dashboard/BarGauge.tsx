import type { CSSProperties, ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { ChartFrame, type ChartFrameWords } from '../ChartFrame'
import { type PanelSpan } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { SPAN } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import { shareOn } from '../stats'
import { valueWriter } from './series.shared'
import { thresholdColor, tokenVar, type Threshold } from '@winterop-com/sokkel-ui/dashboard/thresholds'

/** One bar of a bar gauge. */
export interface GaugeBar {
    name: string
    value: number | null
}

export interface BarGaugeProps {
    title: ReactNode
    subtitle?: ReactNode
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    bars: readonly GaugeBar[]
    min?: number
    max?: number
    thresholds?: readonly Threshold[]
    /** The color token of the bars when there are no thresholds. */
    color?: string
    unit?: string
    decimals?: number
    format?: (value: number) => string
    mode?: 'gradient' | 'basic'
    span?: PanelSpan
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
 * A dashboard panel that shows readings as bars on one scale from `min` to `max`. The thresholds
 * set the color of each bar and its value. Examples are the load of workers and the failure rates
 * of jobs. With `gradient`, each bar fades in from the track. With `basic`, the fill is flat.
 */
export function BarGauge({
    title,
    subtitle,
    info,
    actions,
    menu,
    bars,
    min = 0,
    max = 100,
    thresholds,
    color = 'chart-2',
    unit,
    decimals,
    format,
    mode = 'gradient',
    span = 'third',
    loading,
    empty,
    error,
    technical,
    onRetry,
    stale,
    fullscreen,
    expanded,
    onExpandedChange,
    words,
    className,
}: BarGaugeProps) {
    const write = valueWriter(unit, decimals, format)
    return (
        <ChartFrame
            title={title}
            subtitle={subtitle}
            info={info}
            actions={actions}
            menu={menu}
            exportable={false}
            fullscreen={fullscreen}
            expanded={expanded}
            onExpandedChange={onExpandedChange}
            loading={loading}
            empty={empty}
            error={error}
            technical={technical}
            onRetry={onRetry}
            stale={stale}
            fit
            words={words}
            className={cn(SPAN[span], className)}
        >
            {() => (
                <ul className="flex flex-col gap-1.5 py-1">
                    {bars.map((bar) => {
                        const tone = tokenVar(thresholdColor(bar.value, thresholds) ?? color)
                        const share = bar.value === null ? 0 : shareOn(bar.value, min, max)
                        return (
                            <li
                                key={bar.name}
                                style={{ '--tone': tone } as CSSProperties}
                                className="grid grid-cols-[minmax(0,6rem)_minmax(0,1fr)_auto] items-center gap-2 text-xs"
                            >
                                <span className="truncate font-mono text-muted-foreground">{bar.name}</span>
                                <span
                                    role="meter"
                                    aria-label={bar.name}
                                    aria-valuemin={min}
                                    aria-valuemax={max}
                                    aria-valuenow={bar.value ?? undefined}
                                    className="relative h-4 overflow-hidden rounded-[calc(var(--radius)*0.4)] bg-muted"
                                >
                                    <span
                                        className={cn(
                                            'absolute inset-y-0 left-0 rounded-[inherit]',
                                            mode === 'gradient'
                                                ? 'bg-[linear-gradient(90deg,color-mix(in_oklab,var(--tone)_30%,transparent),var(--tone))]'
                                                : 'bg-(--tone)',
                                        )}
                                        style={{ width: `${(share * 100).toFixed(1)}%` }}
                                    />
                                </span>
                                <span className="min-w-10 text-right font-mono font-medium text-(--tone) tabular-nums">
                                    {bar.value === null ? '—' : write(bar.value)}
                                </span>
                            </li>
                        )
                    })}
                </ul>
            )}
        </ChartFrame>
    )
}
