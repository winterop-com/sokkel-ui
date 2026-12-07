import { useMemo } from 'react'

import type { LegendItem } from '../ChartLegend'
import type { ChartSpec } from '../kinds'
import { SERIES_ORDER } from '../look'
import { formatValue, tokenVar } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import { useWords, type WordsPart } from '@winterop-com/sokkel-ui/lib/words'

/** One series of a dashboard chart panel. `name` names it in the legend, the tooltip and `hidden`. */
export interface PanelSeries {
    name: string
    values: readonly (number | null)[]
    /** A color token's name; series take the categorical order when omitted. */
    color?: string
    /** Series with the same stack are drawn on top of each other. */
    stack?: string
    /** A dashed line, for a reference such as a target or the previous period. */
    dashed?: boolean
}

/** The token a series is drawn in. */
export const seriesToken = (series: PanelSeries, index: number) => series.color ?? SERIES_ORDER[index % SERIES_ORDER.length]

/** The legend items for a panel's series. */
export const legendItems = (series: readonly PanelSeries[]): LegendItem[] =>
    series.map((entry, index) => ({
        key: entry.name,
        label: entry.name,
        color: tokenVar(seriesToken(entry, index)),
        values: entry.values.map((value) => value ?? undefined),
    }))

/** Writes a value with its unit, by `format` when given. */
export function valueWriter(unit = '', decimals?: number, format?: (value: number) => string): (value: number) => string {
    return (value) => (format !== undefined ? format(value) : `${formatValue(value, decimals)}${unit}`)
}

/**
 * How a panel's figures are written, as a chart's spec says it: by `format` alone when given, unit
 * and all, or to `decimals` with the unit after. The value axis' ticks are written the same way, short.
 */
export function panelFormat(
    unit?: string,
    decimals?: number,
    format?: (value: number) => string,
): Pick<ChartSpec, 'format' | 'unit' | 'axes'> {
    if (format === undefined) return { format: (value) => formatValue(value, decimals), unit }
    return { format }
}

/** The field of a panel's rows each category is in. */
export const CATEGORY = 'category'
/** The field of a panel's rows each series is named in. */
export const SERIES = 'series'
/** The field of a panel's rows each figure is in. */
export const FIGURE = 'value'

/** What a panel's data view heads its columns: the categories, the series and the figures. */
export interface PanelWords {
    category: string
    series: string
    value: string
}

export const PANEL_WORDS: PanelWords = { category: 'Category', series: 'Series', value: 'Value' }

/** Where a catalog holds the words a panel's data view heads its columns with. */
export const PANEL_PART: WordsPart<PanelWords> = { id: 'panel', words: PANEL_WORDS }

/** What a panel's chart is called to a screen reader where its title is not plain text, by the kind of panel. */
export interface PanelChartWords {
    chart: string
    bar: string
    combo: string
    gauge: string
    heatmap: string
    radar: string
    timeSeries: string
}

export const PANEL_CHART_WORDS: PanelChartWords = {
    chart: 'Chart',
    bar: 'Bar chart',
    combo: 'Bars and lines',
    gauge: 'Gauge',
    heatmap: 'Heatmap',
    radar: 'Radar chart',
    timeSeries: 'Time series',
}

/** Where a catalog holds the names a panel's chart takes where its title is not plain text. */
export const PANEL_CHART_PART: WordsPart<PanelChartWords> = { id: 'panelChart', words: PANEL_CHART_WORDS }

/** The names a panel's spec gives its fields, from its words over the catalog's over the English defaults. */
export function usePanelFields(given?: Partial<PanelWords>): Record<string, string> {
    const { category, series, value } = useWords(PANEL_PART, given)
    return useMemo(() => ({ [CATEGORY]: category, [SERIES]: series, [FIGURE]: value }), [category, series, value])
}

/**
 * A panel's series as the rows and fields a `Chart` reads: a row per category and series, the
 * categories and series in their order, each series in its color, its stack and dashed as it says.
 */
export function seriesSpec(x: readonly string[], series: readonly PanelSeries[]): ChartSpec {
    const stacks = series.filter((entry) => entry.stack !== undefined).map((entry) => [entry.name, entry.stack ?? ''])
    const dashed = series.filter((entry) => entry.dashed === true).map((entry) => entry.name)
    return {
        rows: series.flatMap((entry) =>
            x.map((category, index) => ({ [CATEGORY]: category, [SERIES]: entry.name, [FIGURE]: entry.values[index] ?? null })),
        ),
        x: CATEGORY,
        y: FIGURE,
        series: SERIES,
        order: x,
        seriesOrder: series.map((entry) => entry.name),
        colors: Object.fromEntries(series.map((entry, index) => [entry.name, seriesToken(entry, index)])),
        ...(stacks.length === 0 ? {} : { stacks: Object.fromEntries(stacks) }),
        ...(dashed.length === 0 ? {} : { dashed }),
    }
}

/**
 * A heatmap's cells as rows a `Chart` reads: a row for every pair of x and y, in y's order and then
 * x's, holding its cells' figures or none, so a column or row with no cells still keeps its place.
 */
export function heatmapRows(
    x: readonly string[],
    y: readonly string[],
    cells: readonly (readonly [x: number, y: number, value: number])[],
): Record<string, string | number | null>[] {
    const figures = new Map<string, number[]>()
    for (const [column, row, figure] of cells) {
        const key = `${String(column)}:${String(row)}`
        figures.set(key, [...(figures.get(key) ?? []), figure])
    }
    return y.flatMap((series, row) =>
        x.flatMap((category, column) =>
            (figures.get(`${String(column)}:${String(row)}`) ?? [null]).map((figure) => ({
                [CATEGORY]: category,
                [SERIES]: series,
                [FIGURE]: figure,
            })),
        ),
    )
}
