import type { EChartsCoreOption } from 'echarts/core'

import { RUN_STATUS_MAP, STATUS_CSS, type StatusMap } from '@winterop-com/sokkel-ui/lib/status'

import { formatNumber, type Aggregate, type Row } from '../data'
import { type ChartLook } from '../look'
import { tokenColor } from '../look.shared'
import { CHART_WORDS, type ChartWords } from './words'

export { CHART_PART, CHART_WORDS, type ChartWords } from './words'

/** The bins of a histogram by width. `start` and `count` fix the start of the first bin and the number of bins. */
export interface HistogramBins {
    width: number
    start?: number
    count?: number
}

/**
 * The data and the look of a chart, read from rows. The kind of the chart decides which fields it
 * reads. Most kinds put the labels of `x` along an axis, combine `y` with `aggregate` and split the
 * rows into series by `series`.
 */
export interface ChartSpec {
    /** The rows that the chart reads. Each row is one record of named fields. */
    rows: readonly Row[]
    /** The field for the category axis, or the first number for a kind that plots two numbers. */
    x?: string
    /** The field, or fields, with the numbers to draw. */
    y?: string | readonly string[]
    /** The field that splits the rows into series. */
    series?: string
    /** A third field that some kinds read: the size of a point, the value of a cell, or the target of a link. */
    value?: string
    /** How to combine the values in one place, or one method for each `y` field in order. */
    aggregate?: Aggregate | readonly Aggregate[]
    /** Stacks the bars and areas on each other, or shows them as shares of the total of each category. */
    stack?: 'stacked' | 'percent'
    /** Draws horizontal bars, with the categories down the side. */
    horizontal?: boolean
    /** The categories that come first, in this order. */
    order?: readonly string[]
    /** The series that come first, in this order. */
    seriesOrder?: readonly string[]
    /**
     * A color token for a series or a category by its name, such as `status-failed`. A token with `/`
     * and a percent has that opacity, such as `muted-foreground/45` for a quiet series.
     */
    colors?: Readonly<Record<string, string>>
    /**
     * The status colors for series and categories with the name of a state. `true` covers the run states
     * (`succeeded`, `failed`, `running` and the others). The app's own `StatusMap` adds its own values,
     * as for `StatusChip` (`ok` in the color of `good`), and the run states stay known. If `colors`
     * gives a name its own token, the name keeps that token.
     */
    statuses?: StatusMap | true
    /**
     * The color tokens that series and categories take in turn when `colors` does not name theirs, such
     * as `['kind-teal', 'kind-blue', 'chart-2']`. The default is the order of the theme. The first token
     * is also the scale of a heatmap.
     */
    palette?: readonly string[]
    /**
     * Writes a figure in tooltips and labels, and in a short form on the ticks of the value axis. For a
     * tick, a compact figure replaces the figure in the text, so `1,500 GB` becomes `1.5K GB`.
     */
    format?: (value: number) => string
    /**
     * The locale of the figures when there is no `format`. A `Chart` uses the locale of the provider
     * (`useLocale`), or `en-US` when there is no provider.
     */
    locale?: string
    /**
     * The unit after each figure, also on the value axis, such as `s` or `%`. A list gives one unit for
     * each `y` field in order.
     */
    unit?: string | readonly string[]
    /**
     * The names of the fields in the chart, such as on the axes and in the tooltip of a scatter. The
     * default is the name of the field itself.
     */
    fieldNames?: Readonly<Record<string, string>>
    /**
     * Fields of the rows that the chart does not draw. The data view of a frame shows them after the
     * fields of the chart. An example is the place that the title of a frame names. `fieldNames` gives
     * their names, and their values show as they are.
     */
    dataFields?: readonly string[]
    /** Draws a smooth line in place of straight lines between the points. */
    smooth?: boolean
    /**
     * Labels every nth category on the category axis, such as every hour of steps of fifteen minutes.
     * Without it, ECharts chooses.
     */
    labelEvery?: number
    /**
     * Writes a category on the category axis and as the title of the tooltip, such as `15:00-16:00` for
     * the hour `15:00`. The default is the category as it is. The rows, `order` and `marks` continue to
     * use the category itself.
     */
    formatCategory?: (category: string) => string
    /**
     * A quiet axis, for bars and lines. There is no value axis and no horizontal lines, and the
     * categories are in the mono typeface. Thus only the marks show the figures, as in a strip of recent
     * runs.
     */
    quiet?: boolean
    /** Draws a bar of zero as a line with a height of one pixel, so that an empty category still has a mark. */
    baseline?: boolean
    /** The space between the bars. `tight` draws the tall bars of a histogram, which almost touch. */
    gap?: 'tight' | 'normal'
    /**
     * The fill of an area: solid, a gradient from its line to the axis, or none. With none, only a step
     * line or the outlines of a radar show.
     */
    fill?: 'solid' | 'gradient' | 'none'
    /** Shows the color scale of a heatmap beside the grid. */
    showScale?: boolean
    /**
     * Writes the total of a ring in its center, with this word below it, such as `runs`. For a gauge,
     * only the word shows, below the figure.
     */
    total?: string
    /**
     * Fits the axes to the figures, so that they do not start at zero. It applies to the axes of a
     * scatter, and to the value axis of a line, an area or a step.
     */
    fit?: boolean
    /**
     * The minimum step between the ticks of the value axis, such as 1 for counts. Thus a small range of
     * whole figures (0 to 1) has ticks at 0 and 1, and never at 0.2 and 0.4. The dashboard panels set it
     * from their `decimals`: one step of the last place.
     */
    minStep?: number
    /**
     * The number of bins of a histogram, or the width of each bin. With `start` and `count` too, it
     * fixes the edges. `ChartGrid` does this for each of its charts, so that they all have the same
     * bins.
     */
    bins?: number | HistogramBins
    /** The steps along the value axis: the thresholds of a gauge or the qualitative bands of a bullet chart. */
    steps?: readonly ChartStep[]
    /** The start of the value axis, for a kind that fixes it, such as the dial of a gauge. */
    min?: number
    /** The end of the value axis, for a kind that fixes it, such as the dial of a gauge. */
    max?: number
    /** The words that the chart itself writes, in tooltips and legends. */
    words?: Partial<ChartWords>
    /** The fields from the outermost in, for a kind with levels (boxes, rings) or with a flow through stages. */
    path?: readonly string[]
    /**
     * The shape of a gauge:
     *
     * - `arc` (the default) fills an open dial.
     * - `ring` fills a full circle.
     * - `half` fills a half circle, which is low enough for a stat tile.
     * - `bands` points at the figure on an arc in the colors of its steps.
     * - `needle` moves a needle on a scale with ticks.
     */
    dial?: GaugeDial
    /**
     * Whether the panels of a linked chart share one value scale, so that a user can compare their
     * heights. The default is `shared` when `series` splits one measure into panels. The default is
     * `own` when each panel is a separate `y` field, such as rain in millimeters beside flow in cubic
     * meters.
     */
    scales?: 'shared' | 'own'
    /** The look of each panel of a linked chart, by the name of its `y` field or series. */
    panels?: Readonly<Record<string, LinkedPanel>>
    /**
     * The part of the shared axis of a linked chart that is in view at the start. Give from and to in
     * percent of the axis, such as `[60, 100]`. Or give the first and last category, such as
     * `['Aug 1', 'Aug 31']`.
     */
    zoom?: readonly [number, number] | readonly [string, string]
    /**
     * The stack of each series, by the name of the series. Series with the same stack are on top of each
     * other. A series without an entry is separate, or goes into the one stack that `stack` draws.
     */
    stacks?: Readonly<Record<string, string>>
    /**
     * Series that show as a thin dashed line without an area or points. Use it for a reference, such as
     * a target or the previous period.
     */
    dashed?: readonly string[]
    /**
     * The look of each series or `y` field in a chart with two axes, by its name: bars or a line, on the
     * left axis or the right.
     */
    layers?: Readonly<Record<string, ChartLayer>>
    /**
     * The value axes of a chart with two axes: the name, unit, format and range of each. In a chart with
     * one value axis, the unit of `left` is on the ticks in place of the spec's unit. This applies in
     * both directions of the axis.
     */
    axes?: Readonly<{ left?: ChartAxis; right?: ChartAxis }>
    /**
     * The value at the end of each spoke of a radar, by the name of its category. It replaces the one
     * scale that `max` sets.
     */
    rims?: Readonly<Record<string, number>>
    /** Draws the rings of a radar as circles and not as polygons. */
    round?: boolean
    /** The number of rings in the scale of a radar. The default is 4. */
    levels?: number
    /**
     * The color tokens of a heatmap's scale. One token gives shades from the color of the card to that
     * token. More than one token gives steps in that order. The default is `colors.value` or the first
     * color of the palette.
     */
    scale?: string | readonly string[]
    /** Writes the figure of a gauge at the small figure size, for a dial in a small box. */
    small?: boolean
    /**
     * The bands of a fan from the outermost in, each from its `low` field to its `high` field. An
     * example is `[{ low: 'q10', high: 'q90' }, { low: 'q25', high: 'q75' }]`.
     */
    bands?: readonly ChartBand[]
    /** The field that shows as dots and not as a line: the observed values of a fan beside its forecast. */
    points?: string
    /** The field that shows as a solid line on the rows before the forecast of a fan: the earlier values. */
    history?: string
    /**
     * Whether the median of a fan starts at the last `history` figure before the forecast, so that
     * history and forecast are one line. The default is true. With false, the median starts separately.
     */
    bridge?: boolean
    /** Vertical lines at categories of `x`, each dashed and with a label, such as the start of a forecast or a release. */
    marks?: readonly ChartMark[]
    /**
     * Horizontal lines at values, such as a target or a reference. Each is dashed, with its value at the
     * end. The value axis includes each value, also when it is above or below every figure.
     */
    targets?: readonly ChartTarget[]
    /**
     * The fields of a candlestick chart for the open, high, low and close of each category, and for its
     * volume. The volume shows as bars in a panel below the candles. `style` can draw plain bars with
     * ticks for open and close in place of the candles.
     */
    ohlc?: ChartOhlc
    /**
     * The moving averages that a candlestick chart draws from its closes. Each is a line for this number
     * of categories, such as `[5, 20]`.
     */
    averages?: readonly number[]
}

/** The fields that a candlestick chart reads. See `ChartSpec.ohlc`. */
export interface ChartOhlc {
    /** The field with the opening figure of a category. */
    open: string
    /** The field with its highest figure. */
    high: string
    /** The field with its lowest figure. */
    low: string
    /** The field with its closing figure. */
    close: string
    /** The field with its volume, which shows as bars in a panel below the candles. By default there is no volume. */
    volume?: string
    /**
     * The look. `candles` (the default) have a body from open to close. `bars` have a tick at the left
     * for the open and at the right for the close.
     */
    style?: 'candles' | 'bars'
}

/** One band of a fan. See `ChartSpec.bands`. */
export interface ChartBand {
    /** The field for the start of the band. */
    low: string
    /** The field for the end of the band. */
    high: string
    /**
     * The name of the band in the legend and the tooltip. The default is the figures in the names of the
     * fields: `10-90` for `q10` and `q90`.
     */
    label?: string
}

/** A vertical line at one category. See `ChartSpec.marks`. */
export interface ChartMark {
    /** The category of `x` for the line. */
    x: string
    /** What the line marks, as text at its top. */
    label?: string
    /** A color token. The default is the muted foreground. */
    color?: string
}

/** A horizontal line at one value. See `ChartSpec.targets`. */
export interface ChartTarget {
    value: number
    /** The name of the line, before its value at the end, such as Target. */
    label?: string
    /** A color token. The default is the muted foreground. */
    color?: string
}

/** The look of one series in a chart with two axes. See `ChartSpec.layers`. */
export interface ChartLayer {
    /** Bars or a line. By default, the first series is bars and the others are lines. */
    mark?: 'bar' | 'line'
    /** The value axis of the series. By default, the first series is on the left and the others are on the right. */
    axis?: 'left' | 'right'
}

/** One value axis of a chart with two axes. See `ChartSpec.axes`. */
export interface ChartAxis {
    /** The name of the measure, above the axis. */
    name?: string
    /**
     * The unit after its ticks and figures, in place of the unit of the spec. It applies when the axis
     * has no `format` of its own.
     */
    unit?: string
    /**
     * Writes its figures in tooltips and, in a short form, on its ticks. The text includes the unit. It
     * replaces the `format` of the spec.
     */
    format?: (value: number) => string
    /** The minimum step between its ticks, in place of `minStep` of the spec. */
    minStep?: number
    min?: number
    max?: number
}

/** The shapes for the dial of a gauge. See `ChartSpec.dial`. */
export type GaugeDial = 'arc' | 'ring' | 'half' | 'bands' | 'needle'

/** The look of one panel of a linked chart. */
export interface LinkedPanel {
    /** Bars, a line, or a line with a fill below it. The default is a line. */
    mark?: 'bar' | 'line' | 'area'
    /**
     * Whether the panel is upside down. Its value axis starts at zero at the top and goes down, as for
     * rainfall above the flow of a river.
     */
    hang?: boolean
    /**
     * The share of the panel in the height, compared with the other panels. The default is 1, so a panel
     * of 2 is two times as high as a panel of 1.
     */
    weight?: number
}

/**
 * Builds the ECharts option of a kind from the spec and the look of the theme. `hidden` names the
 * entries that the legend of the frame hides. It is for a kind with entries that ECharts cannot hide by
 * the name of a series.
 */
export type ChartBuilder = (spec: ChartSpec, look: ChartLook, hidden?: ReadonlySet<string>) => EChartsCoreOption

/**
 * A kind of chart. `build` draws it. The entries for the legend of a frame are in `LEGENDS`, which is
 * separate, so that a legend loads no builder.
 */
export interface ChartKindDef {
    build: ChartBuilder
}

/** The token a status color is drawn in, as `colors` names one: `status-failed`, `good`. */
const statusToken = (css: string) => css.slice('var(--'.length, -1)

/**
 * The spec with every state `statuses` knows given its status color in `colors`, under the colors
 * the spec names itself; the spec as it is without `statuses`. A kind's builder and its legend read
 * the spec through it, so every color the spec names reaches both alike.
 */
export function withStatuses(spec: ChartSpec): ChartSpec {
    const statuses = spec.statuses
    if (statuses === undefined) return spec
    const map: StatusMap = statuses === true ? RUN_STATUS_MAP : { ...RUN_STATUS_MAP, ...statuses }
    const colors = Object.fromEntries(Object.entries(map).map(([name, status]) => [name, statusToken(STATUS_CSS[status.color])]))
    return { ...spec, colors: { ...colors, ...spec.colors } }
}

/** The `index`th token of the spec's palette, or undefined where it gives none. */
export function paletteToken(spec: ChartSpec, index: number): string | undefined {
    const palette = spec.palette
    return palette === undefined || palette.length === 0 ? undefined : palette[index % palette.length]
}

/** A legend entry's color: the token the spec names for it, or the next in the spec's palette or the theme's order. */
export function legendColor(spec: ChartSpec, name: string, index: number, order: readonly string[]): string {
    return tokenColor(spec.colors?.[name] ?? paletteToken(spec, index) ?? order[index % order.length])
}

/** A series' color: the token the spec names for it, or the next in the spec's palette or the theme's order. */
export function colorOf(spec: ChartSpec, look: ChartLook, name: string, index: number): string {
    const token = spec.colors?.[name] ?? paletteToken(spec, index)
    return token === undefined ? look.series[index % look.series.length] : look.token(token)
}

/**
 * One step of a scale, from its `value` to the value of the next step: a threshold of a gauge or a band
 * of a bullet chart. The chart ignores the `value` of the first step, which starts at the start of the
 * axis.
 */
export interface ChartStep {
    value?: number
    /** A color token. The bands of a bullet chart without one are shades of gray, with the darkest first. */
    color?: string
    /** The meaning of the step, such as `Poor`, for the legend. */
    label?: string
}

/** The spec's words over the English defaults. */
export const wordsOf = (spec: ChartSpec): ChartWords => ({ ...CHART_WORDS, ...spec.words })

/** What a measured field is called in a tooltip: its name from `fieldNames`, the field itself, or the count word where rows are counted. */
export const measureName = (spec: ChartSpec, field: string | undefined): string =>
    field === undefined ? wordsOf(spec).count : (spec.fieldNames?.[field] ?? field)

/** The unit written after the `index`th `y` field's figures. */
export function unitAt(spec: ChartSpec, index = 0): string {
    if (spec.unit === undefined) return ''
    return typeof spec.unit === 'string' ? spec.unit : (spec.unit[index] ?? '')
}

/** The figure as a tooltip or a label writes it, with the spec's unit, or the unit of the `field`th `y` field. */
export function written(spec: ChartSpec, value: number | null | undefined, field = 0): string {
    if (value === null || value === undefined) return '-'
    return `${spec.format === undefined ? formatNumber(value, spec.locale) : spec.format(value)}${unitAt(spec, field)}`
}

/** The `y` fields as a list. */
export const fieldsOf = (spec: ChartSpec): string[] => (spec.y === undefined ? [] : typeof spec.y === 'string' ? [spec.y] : [...spec.y])

/** The field whose sum is a sankey link's width, or a nesting node's size, or none where rows are counted. */
export const weightOf = (spec: ChartSpec) => (typeof spec.y === 'string' ? spec.y : spec.y?.[0])

/** The stack a series joins: the one `stacks` names for it, or the one stack `stack` draws. */
export const stackOf = (spec: ChartSpec, name: string): string | undefined =>
    spec.stacks?.[name] ?? (spec.stack === undefined ? undefined : 'all')

/** Whether a series is drawn dashed, as a reference. */
export const isDashed = (spec: ChartSpec, name: string): boolean => spec.dashed?.includes(name) === true

/** A category as the chart writes it: through `formatCategory` where the spec has one. */
export const categoryText = (spec: ChartSpec, category: string): string =>
    spec.formatCategory === undefined ? category : spec.formatCategory(category)

/** A category axis' label formatter where the spec has `formatCategory`, to spread into its `axisLabel`. */
export function categoryLabels(spec: ChartSpec): { formatter?: (category: string) => string } {
    const format = spec.formatCategory
    return format === undefined ? {} : { formatter: (category: string) => format(category) }
}

/** Whether a tooltip's value is a figure the chart draws: a missing one (null, or ECharts' `-`) is left out of the tooltip. */
export const isFigure = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
