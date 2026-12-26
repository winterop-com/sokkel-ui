'use client'

import { cn } from '../../lib/cn'
import { formatValue, tokenVar, type Threshold } from './thresholds'
import { useLocale, useWords } from '../../lib/words'
import { THRESHOLD_LEGEND_PART, thresholdBands } from './ThresholdLegend.shared'

export { THRESHOLD_LEGEND_PART, THRESHOLD_LEGEND_WORDS, thresholdBands } from './ThresholdLegend.shared'

export interface ThresholdWords {
    /** The range of the first band. `{value}` is the start of the second band. */
    below: string
    /** The range of a band in the middle. */
    range: string
    /** The range of the last band. */
    atLeast: string
    noData: string
}

export interface ThresholdLegendProps {
    thresholds: readonly Threshold[]
    /** A name for each band, in order. */
    labels?: readonly string[]
    title?: string
    layout?: 'list' | 'bar'
    /** The text after each value. */
    unit?: string
    decimals?: number
    format?: (value: number) => string
    /** Shows the swatch for no data, with this label or the default one. */
    noData?: boolean | string
    words?: Partial<ThresholdWords>
    className?: string
}

/**
 * The legend of a threshold scale, which also colors a stat tile, a gauge or the cells of a
 * scorecard. As a list, each band is a swatch with its name and its range. As a bar, the bands are
 * end to end in one strip. The values where they meet are below the joins, and the names of the
 * bands are below them. `labels` names the bands in order, such as "Behind", "Close" and "On
 * target". `noData` adds the swatch for a missing value.
 */
export function ThresholdLegend({
    thresholds,
    labels,
    title,
    layout = 'list',
    unit = '',
    decimals,
    format,
    noData = false,
    words: given,
    className,
}: ThresholdLegendProps) {
    const words = useWords(THRESHOLD_LEGEND_PART, given)
    const locale = useLocale()
    const write = (value: number) => (format !== undefined ? format(value) : `${formatValue(value, decimals, locale)}${unit}`)
    const bands = thresholdBands(thresholds, write, words)
    const missing = noData === false ? undefined : noData === true ? words.noData : noData
    if (layout === 'bar') {
        return (
            <figure className={cn('flex min-w-0 flex-col gap-1 text-xs', className)}>
                {title !== undefined && <figcaption className="font-medium">{title}</figcaption>}
                <div className="flex min-w-0 items-start gap-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex h-2 gap-px overflow-hidden rounded-mini">
                            {bands.map((band, index) => (
                                <span key={index} className="flex-1" style={{ background: tokenVar(band.color) }} />
                            ))}
                        </div>
                        <div className="relative h-4">
                            {thresholds.slice(1).map((step, index) => (
                                <span
                                    key={index}
                                    className="absolute top-0 -translate-x-1/2 text-muted-foreground tabular-nums"
                                    style={{ left: `${((index + 1) / bands.length) * 100}%` }}
                                >
                                    {step.value === undefined ? '' : write(step.value)}
                                </span>
                            ))}
                        </div>
                        {labels !== undefined && (
                            <div className="flex">
                                {bands.map((band, index) => (
                                    <span key={index} className="flex-1 truncate text-center">
                                        {labels[index] ?? band.range}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    {missing !== undefined && (
                        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                            <Swatch color={undefined} />
                            {missing}
                        </span>
                    )}
                </div>
            </figure>
        )
    }
    return (
        <figure className={cn('flex min-w-0 flex-col gap-1 text-xs', className)}>
            {title !== undefined && <figcaption className="font-medium">{title}</figcaption>}
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {bands.map((band, index) => (
                    <li key={index} className="flex min-w-0 items-center gap-1.5">
                        <Swatch color={band.color} />
                        {labels?.[index] !== undefined && <span>{labels[index]}</span>}
                        {band.range !== '' && <span className="text-muted-foreground tabular-nums">{band.range}</span>}
                    </li>
                ))}
                {missing !== undefined && (
                    <li className="flex items-center gap-1.5 text-muted-foreground">
                        <Swatch color={undefined} />
                        {missing}
                    </li>
                )}
            </ul>
        </figure>
    )
}

/** A band's swatch, or a hatched one for a missing value. */
function Swatch({ color }: { color: string | undefined }) {
    return (
        <span
            aria-hidden
            className={cn(
                'size-3 shrink-0 rounded-mini ring-1 ring-foreground/15 ring-inset',
                color === undefined &&
                    'bg-[repeating-linear-gradient(135deg,var(--muted)_0,var(--muted)_2px,transparent_2px,transparent_4px)]',
            )}
            style={color === undefined ? undefined : { background: tokenVar(color) }}
        />
    )
}
