import { SERIES_ORDER } from '../look.shared'
import type { LegendItem } from '../ChartLegend'
import { tokenVar, formatValue } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import type { ChartSpec } from '../kinds'
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { PanelSeries, PanelWords, PanelChartWords } from './series'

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
 * and all, or to `decimals` with the unit after. The value axis' ticks are written the same way, short,
 * and with `decimals` never closer than one step of the last place written (`minStepOf`).
 */
export function panelFormat(
    unit?: string,
    decimals?: number,
    format?: (value: number) => string,
): Pick<ChartSpec, 'format' | 'unit' | 'axes' | 'minStep'> {
    const step = minStepOf(decimals)
    const least = step === undefined ? {} : { minStep: step }
    if (format === undefined) return { format: (value) => formatValue(value, decimals), unit, ...least }
    return { format, ...least }
}

/**
 * The least step a value axis ticks at for figures written to `decimals` places: 1 for none, as
 * counts are, 0.1 for one, so no tick falls between two figures the panel can write.
 */
export const minStepOf = (decimals: number | undefined): number | undefined =>
    decimals === undefined || !Number.isInteger(decimals) || decimals < 0 ? undefined : Number((10 ** -decimals).toPrecision(1))

/** The field of a panel's rows each category is in. */
export const CATEGORY = 'category'

/** The field of a panel's rows each series is named in. */
export const SERIES = 'series'

/** The field of a panel's rows each figure is in. */
export const FIGURE = 'value'

export const PANEL_WORDS: PanelWords = { category: 'Category', series: 'Series', value: 'Value' }

/** Where a catalog holds the words a panel's data view heads its columns with. */
export const PANEL_PART: WordsPart<PanelWords> = { id: 'panel', words: PANEL_WORDS }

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
