'use client'

import { Meter as MeterPrimitive } from '@base-ui/react/meter'
import { createContext, useContext } from 'react'

import { cn } from '../../lib/cn'
import { formatPercent } from '../../lib/percent.shared'
import { useLocale } from '../../lib/words'
import { meterTone } from './meter.shared'

export { meterTone } from './meter.shared'

/** The position of a meter's value and its limits: below `low`, between them, or above `high`, or none without limits. */
export type MeterTone = 'good' | 'warning' | 'critical' | 'none'

/**
 * Which end of the scale is good. Use `low` for a thing that fills up (a disk, a quota), and `high`
 * for a thing that must stay full (a battery).
 */
export type MeterOptimum = 'low' | 'high'

const Look = createContext<{ tone: MeterTone; said: string | undefined }>({ tone: 'none', said: undefined })

export type MeterProps = MeterPrimitive.Root.Props & {
    /** The end of the good part of the scale. The bar is good up to this value, and has the warning tone above it. */
    low?: number
    /** The value above which the scale is critical. */
    high?: number
    /** Which end is good. The default is the low end, so that a fuller bar is worse. */
    optimum?: MeterOptimum
}

/** Each tone's fill. */
const FILL: Record<MeterTone, string> = { good: 'bg-good', warning: 'bg-warning', critical: 'bg-critical', none: 'bg-primary' }

/**
 * A bar that shows an amount on a known scale: the used part of a disk or a quota, or the charge of
 * a battery. For work in progress, use `Progress`.
 *
 * With `low` and `high`, the bar has a tone: good up to `low`, the warning tone up to `high`, and
 * critical above it. `optimum="high"` reverses this, for a scale whose full end is good. Without a
 * `format`, a screen reader reads the value as a full percentage in the locale.
 */
function Meter({ className, children, value, min = 0, max = 100, low, high, optimum, format, getAriaValueText, ...props }: MeterProps) {
    const locale = useLocale()
    const said =
        format === undefined && Number.isFinite(value) && max > min ? formatPercent((value - min) / (max - min), locale) : undefined
    const tone = meterTone(value, low, high, optimum)
    return (
        <Look.Provider value={{ tone, said }}>
            <MeterPrimitive.Root
                value={value}
                min={min}
                max={max}
                format={format}
                getAriaValueText={getAriaValueText ?? (said === undefined ? undefined : () => said)}
                data-slot="meter"
                data-tone={tone}
                className={cn('flex flex-wrap gap-x-3 gap-y-1.5', className)}
                {...props}
            >
                {children}
                <MeterTrack>
                    <MeterIndicator />
                </MeterTrack>
            </MeterPrimitive.Root>
        </Look.Provider>
    )
}

export type MeterTrackProps = MeterPrimitive.Track.Props

function MeterTrack({ className, ...props }: MeterTrackProps) {
    return (
        <MeterPrimitive.Track
            data-slot="meter-track"
            className={cn('relative block h-1.5 w-full overflow-hidden rounded-full bg-muted', className)}
            {...props}
        />
    )
}

export type MeterIndicatorProps = MeterPrimitive.Indicator.Props

function MeterIndicator({ className, ...props }: MeterIndicatorProps) {
    const { tone } = useContext(Look)
    return (
        <MeterPrimitive.Indicator
            data-slot="meter-indicator"
            className={cn('block h-full rounded-full transition-all duration-base', FILL[tone], className)}
            {...props}
        />
    )
}

export type MeterLabelProps = MeterPrimitive.Label.Props

function MeterLabel({ className, ...props }: MeterLabelProps) {
    return <MeterPrimitive.Label data-slot="meter-label" className={cn('text-sm font-medium', className)} {...props} />
}

export type MeterValueProps = MeterPrimitive.Value.Props

function MeterValue({ className, children, ...props }: MeterValueProps) {
    const { tone, said } = useContext(Look)
    return (
        <MeterPrimitive.Value
            data-slot="meter-value"
            className={cn(
                'ml-auto text-sm tabular-nums',
                tone === 'critical' ? 'font-medium text-critical-ink' : tone === 'warning' ? 'text-warning-ink' : 'text-muted-foreground',
                className,
            )}
            {...props}
        >
            {children ?? (said === undefined ? undefined : () => said)}
        </MeterPrimitive.Value>
    )
}

export { Meter, MeterTrack, MeterIndicator, MeterLabel, MeterValue }
