import { SERIES_ORDER } from '../look.shared'
import type { LegendItem } from '../ChartLegend'
import { tokenVar, formatValue } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import type { ChartSpec } from '../kinds'
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { PanelSeries, PanelWords, PanelChartWords } from './series'

/** The color token of a series. */
export const seriesToken = (series: PanelSeries, index: number) => series.color ?? SERIES_ORDER[index % SERIES_ORDER.length]

/** The legend items for the series of a panel. */
export const legendItems = (series: readonly PanelSeries[]): LegendItem[] =>
    series.map((entry, index) => ({
        key: entry.name,
        label: entry.name,
        color: tokenVar(seriesToken(entry, index)),
        values: entry.values.map((value) => value ?? undefined),
    }))

/** Writes a value with its unit, or with `format` when the app gives it. */
export function valueWriter(unit = '', decimals?: number, format?: (value: number) => string): (value: number) => string {
    return (value) => (format !== undefined ? format(value) : `${formatValue(value, decimals)}${unit}`)
}

/**
 * How a panel writes its figures, in the form of a chart's spec. If the app gives `format`, only that
 * writes the figure, including the unit. If not, the figure has `decimals` decimal places, and then the
 * unit. The ticks of the value axis have the same format in a short form. With `decimals`, they are
 * never closer than one step of the last place (`minStepOf`).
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
 * The minimum step between the ticks of a value axis for figures with `decimals` decimal places. It is
 * 1 for zero places, as for counts, and 0.1 for one place. Thus no tick is between two figures that the
 * panel can write.
 */
export const minStepOf = (decimals: number | undefined): number | undefined =>
    decimals === undefined || !Number.isInteger(decimals) || decimals < 0 ? undefined : Number((10 ** -decimals).toPrecision(1))

/** The field for the category in the rows of a panel. */
export const CATEGORY = 'category'

/** The field for the name of the series in the rows of a panel. */
export const SERIES = 'series'

/** The field for the figure in the rows of a panel. */
export const FIGURE = 'value'

export const PANEL_WORDS: PanelWords = { category: 'Category', series: 'Series', value: 'Value' }

/** Where a catalog holds the column heads of a panel's data view. */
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

/** Where a catalog holds the names of a panel's chart, for a panel whose title is not plain text. */
export const PANEL_CHART_PART: WordsPart<PanelChartWords> = { id: 'panelChart', words: PANEL_CHART_WORDS }

/**
 * The series of a panel as the rows and fields that a `Chart` reads. There is one row for each category
 * and series, and both keep their order. Each series keeps its color, its stack and its dashes.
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
 * The cells of a heatmap as rows that a `Chart` reads. There is a row for every pair of x and y, in the
 * order of y and then of x. The row holds the figure of its cell, or none. Thus a column or a row
 * without cells keeps its place.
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
