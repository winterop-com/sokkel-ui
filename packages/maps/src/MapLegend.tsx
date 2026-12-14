'use client'

import { List, X } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useLocale, useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { useOptionalMapContext } from './context'
import type { PointShape } from './PointLayer'
import { NO_DATA_BACKGROUND, NO_DATA_POINT_COLOR, classLabels, scaleColors, type ClassWords, type ColorScale } from './scale'
import { LEGEND_COLLAPSE_BELOW, MAP_LEGEND_PART, legendNarrow, legendOpen, legendSwatch } from './MapLegend.shared'

export { LEGEND_COLLAPSE_BELOW, MAP_LEGEND_PART, MAP_LEGEND_WORDS, legendNarrow, legendOpen, legendSwatch } from './MapLegend.shared'

/** One line of a legend that keys something other than a scale, such as the selection's emphasis. */
export interface MapLegendEntry {
    label: string
    /** Any CSS color, a token included: the swatch's fill. */
    color: string
    /** The swatch's edge, for what the map draws with an outline of its own color. */
    edge?: string
    /**
     * How much of `color` the inside of an area or a point carries, from 0 to 1, as a layer's `fill`
     * draws it: the swatch is that wash over the card, inside an edge of `edge`, or of the full
     * color when no edge is given.
     */
    fill?: number
    /**
     * A round swatch for points, a square one for areas or a stroke for lines, or a point's shape
     * (`PointLayer`'s `shape`, a track's `mark`); the legend's `shape` when not given.
     */
    shape?: MapLegendShape
}

/**
 * What a legend's swatches stand for: areas, points or lines, or points in a shape a `PointLayer`
 * or a track's mark draws (a circle is a point).
 */
export type MapLegendShape = 'area' | 'point' | 'line' | PointShape

function Swatch({ background, edge, shape }: { background: string; edge?: string; shape: MapLegendShape }) {
    if (shape === 'line') return <span aria-hidden className="h-0.75 w-3 shrink-0 rounded-mini" style={{ background }} />
    return (
        <span
            aria-hidden
            className={cn(
                'shrink-0',
                edge === undefined ? 'ring-1 ring-foreground/15 ring-inset' : 'border-2',
                shape === 'point' || shape === 'circle'
                    ? 'size-3 rounded-full'
                    : shape === 'area'
                      ? 'size-3 rounded-mini'
                      : 'mx-px size-2.5 rounded-mini',
                shape === 'diamond' && 'rotate-45',
            )}
            style={{ background, borderColor: edge }}
        />
    )
}

function Count({ value }: { value: number | undefined }) {
    const locale = useLocale()
    if (value === undefined) return null
    return <span className="ml-auto pl-3 text-muted-foreground tabular-nums">{value.toLocaleString(locale)}</span>
}

/** The words a legend says, its classes' among them. */
export interface MapLegendWords extends ClassWords {
    /** What the button a collapsed legend shows says where the legend has no title. */
    legend: string
    /** The name of the button that collapses the legend again. */
    hide: string
    /** The entry for features with no value, where `noData` is on and names none. */
    noData: string
}

/** The width of the map an element is in, followed as it resizes; null outside a map or before it is measured. */
function useMapWidth(scope: HTMLElement | null): number | null {
    const [width, setWidth] = useState<number | null>(null)
    useLayoutEffect(() => {
        if (scope === null) return
        const measure = () => setWidth(scope.clientWidth)
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(scope)
        return () => observer.disconnect()
    }, [scope])
    return scope === null ? null : width
}

export interface MapLegendProps {
    title?: string
    /** A line under the title, such as the period or the unit. */
    description?: string
    scale?: ColorScale
    /** Lines keyed by their own colors, after the scale's classes or in place of a scale. */
    entries?: readonly MapLegendEntry[]
    /** How a sequential or diverging scale is drawn; a categorical scale is always a list. */
    layout?: 'ramp' | 'list'
    /** Words under the two ends of a ramp, such as "Fewer" and "More". */
    captions?: [string, string]
    /** Whether the swatches stand for areas, points or lines. */
    shape?: MapLegendShape
    /** Shows the no-data swatch, with this label or "No data". */
    noData?: boolean | string
    /** How many features fall in each class (or each entry, without a scale), in order. */
    counts?: number[]
    noDataCount?: number
    /** Draws the legend in its own card. */
    framed?: boolean
    /**
     * The width in pixels of the map a framed legend is in below which it starts collapsed to a
     * button that opens it, so it does not cover a phone's map; `false` keeps it open at any width.
     */
    collapseBelow?: number | false
    className?: string
    words?: Partial<MapLegendWords>
}

/**
 * The key to a map's colors, in a card, or bare inside a panel that frames it already.
 *
 * A categorical scale is a list of swatches. A sequential or diverging scale is a stepped ramp
 * with its breaks under it, or the same list with each class's range written out. `noData` adds
 * the swatch a feature without a value is drawn in: hatched for areas, gray for points and lines. `counts`
 * puts the number of features in each class beside it, in the list.
 *
 * Without a scale, `entries` lists what the map's colors mean line by line, each swatch with its
 * own fill and edge: the selected area, the areas under it and the rest, from `AREA_EMPHASIS`.
 *
 * On a map narrower than `collapseBelow` pixels, as on a phone, a framed legend starts collapsed to
 * a button with its title, which opens it; the open legend then has a button that collapses it
 * again. On a wider map, or outside one, it is always open, with neither button.
 */
export function MapLegend({
    title,
    description,
    scale,
    entries = [],
    layout = 'ramp',
    captions,
    shape = 'area',
    noData = false,
    counts,
    noDataCount,
    framed = true,
    collapseBelow = LEGEND_COLLAPSE_BELOW,
    className,
    words: given,
}: MapLegendProps) {
    const words = useWords(MAP_LEGEND_PART, given)
    const map = useOptionalMapContext()
    const width = useMapWidth(framed ? (map?.scope ?? null) : null)
    const [opened, setOpened] = useState(false)
    const narrow = legendNarrow(width, collapseBelow)
    if (!legendOpen(width, collapseBelow, opened))
        return (
            <Button
                variant="outline"
                size="sm"
                aria-expanded={false}
                className={cn('self-start bg-card text-foreground shadow-surface hover:bg-hover dark:bg-card', className)}
                onClick={() => setOpened(true)}
            >
                <List aria-hidden />
                {title ?? words.legend}
            </Button>
        )
    const colors = scale === undefined ? [] : scaleColors(scale)
    const labels = scale === undefined ? [] : classLabels(scale, words)
    const list = scale === undefined || scale.kind === 'categorical' || layout === 'list'
    const classes: MapLegendEntry[] = colors.map((color, index) => ({ label: labels[index], color }))
    const lines = list ? [...classes, ...entries] : entries
    const noDataLabel = typeof noData === 'string' ? noData : words.noData
    const headed = title !== undefined || description !== undefined
    return (
        <section
            aria-label={title ?? description}
            className={cn(
                'text-xs text-card-foreground',
                framed && 'w-56 max-w-full rounded-surface bg-card/95 px-3 py-2.5 shadow-surface ring-1 ring-foreground/10',
                className,
            )}
        >
            {narrow && (
                <Button
                    variant="ghost"
                    size="xs"
                    square
                    aria-expanded
                    aria-label={words.hide}
                    className="float-right -mt-1 -mr-1.5 ml-1 text-muted-foreground"
                    onClick={() => setOpened(false)}
                >
                    <X aria-hidden />
                </Button>
            )}
            {title !== undefined && <h3 className="leading-snug font-medium">{title}</h3>}
            {description !== undefined && <p className="leading-snug text-muted-foreground">{description}</p>}
            {scale !== undefined && !list && (
                <div className={cn(headed && 'mt-2')}>
                    <div
                        className="flex h-2.5 overflow-hidden rounded-mini ring-1 ring-foreground/10"
                        role="img"
                        aria-label={labels.join(', ')}
                    >
                        {colors.map((color, index) => (
                            <span key={index} className="flex-1" style={{ background: color }} />
                        ))}
                    </div>
                    <div aria-hidden className="relative mt-1 h-4 text-2xs text-muted-foreground tabular-nums">
                        {scale.breaks.map((value, index) => (
                            <span
                                key={value}
                                className="absolute top-0 -translate-x-1/2 whitespace-nowrap"
                                style={{ left: `${((index + 1) / colors.length) * 100}%` }}
                            >
                                {scale.format(value)}
                            </span>
                        ))}
                    </div>
                    {captions !== undefined && (
                        <div className="flex justify-between text-2xs text-muted-foreground">
                            <span>{captions[0]}</span>
                            <span>{captions[1]}</span>
                        </div>
                    )}
                </div>
            )}
            {lines.length > 0 && (
                <ul className={cn('space-y-1', (headed || !list) && 'mt-2')}>
                    {lines.map((line, index) => (
                        <li key={line.label} className="flex items-center gap-2">
                            <Swatch {...legendSwatch(line, line.shape ?? shape)} shape={line.shape ?? shape} />
                            <span className="tabular-nums">{line.label}</span>
                            <Count value={counts?.[index]} />
                        </li>
                    ))}
                </ul>
            )}
            {noData !== false && (
                <div className={cn('flex items-center gap-2', list ? 'mt-1' : 'mt-1.5')}>
                    <Swatch background={shape === 'area' ? NO_DATA_BACKGROUND : NO_DATA_POINT_COLOR} shape={shape} />
                    <span>{noDataLabel}</span>
                    <Count value={noDataCount} />
                </div>
            )}
        </section>
    )
}
