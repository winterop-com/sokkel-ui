import type { EChartsCoreOption } from 'echarts/core'

import { RUN_STATUS_MAP, STATUS_CSS, type StatusMap } from '@winterop-com/sokkel-ui/lib/status'

import { formatNumber, type Aggregate, type Row } from '../data'
import { type ChartLook } from '../look'
import { tokenColor } from '../look.shared'
import { CHART_WORDS, type ChartWords } from './words'

export { CHART_PART, CHART_WORDS, type ChartWords } from './words'

/**
 * What a chart draws, read from rows. Which fields each kind reads is said by the kind: most put
 * `x`'s labels along an axis, combine `y` by `aggregate` and split the rows into series by
 * `series`.
 */
/** A histogram's bins by width: how wide each is, and where the first starts and how many there are where they are fixed. */
export interface HistogramBins {
    width: number
    start?: number
    count?: number
}

export interface ChartSpec {
    /** The rows the chart reads, one record of named fields each. */
    rows: readonly Row[]
    /** The field along the category axis, or the first number for a kind that plots two. */
    x?: string
    /** The field, or fields, whose numbers are drawn. */
    y?: string | readonly string[]
    /** The field that splits the rows into series. */
    series?: string
    /** A third field some kinds read: a point's size, a cell's value, a link's target. */
    value?: string
    /** How the values that fall in one place are combined, or one way for each `y` field in order. */
    aggregate?: Aggregate | readonly Aggregate[]
    /** Bars and areas stacked on each other, or as shares of each category's total. */
    stack?: 'stacked' | 'percent'
    /** Bars running sideways, categories down the side. */
    horizontal?: boolean
    /** Categories in this order first. */
    order?: readonly string[]
    /** Series in this order first. */
    seriesOrder?: readonly string[]
    /**
     * A color token for a series or a category by its name, such as `status-failed`; a token with
     * `/` and a percent after it is drawn that opaque, such as `muted-foreground/45` for a quiet series.
     */
    colors?: Readonly<Record<string, string>>
    /**
     * Series and categories named for a state, each in that state's status color: `true` for the
     * run states (`succeeded`, `failed`, `running` and the rest), or the app's own `StatusMap`, as
     * `StatusChip` reads it, for values of its own (`ok` drawn `good`); the run states are known
     * either way. A name `colors` gives a token of its own keeps it.
     */
    statuses?: StatusMap | true
    /**
     * The color tokens series and categories take in turn where `colors` names none of their own,
     * such as `['kind-teal', 'kind-blue', 'chart-2']`; the theme's order by default. The first is
     * also a heatmap's scale.
     */
    palette?: readonly string[]
    /**
     * How a figure is written in tooltips and labels, and on the value axis' ticks, short there:
     * the figure it writes for a tick is swapped for a compact one, so `1,500 GB` reads `1.5K GB`.
     */
    format?: (value: number) => string
    /** The locale figures are written in without a `format`; a `Chart` takes the provider's (`useLocale`), `en-US` without one. */
    locale?: string
    /** A unit written after each figure, on the value axis too, such as `s` or `%`, or one for each `y` field in order. */
    unit?: string | readonly string[]
    /** What a field is called where the chart names it, such as a scatter's axes and tooltip; the field's own name where none is given. */
    fieldNames?: Readonly<Record<string, string>>
    /**
     * Fields of the rows the chart does not draw, shown in a frame's data view after the ones it
     * does, such as the place a frame's title names; named through `fieldNames`, written as they are.
     */
    dataFields?: readonly string[]
    /** A line drawn smooth rather than straight between points. */
    smooth?: boolean
    /** Labels every nth category on the category axis, such as every hour of fifteen-minute steps; ECharts picks when omitted. */
    labelEvery?: number
    /**
     * How a category is written on the category axis and as the tooltip's title, such as an hour
     * `15:00` written `15:00-16:00`; the category as it is by default. The rows, `order` and `marks`
     * keep naming the category itself.
     */
    formatCategory?: (category: string) => string
    /**
     * A quiet axis, for bars and lines: no value axis and no lines across, the categories written in
     * the mono typeface, so the marks alone carry the figures, as in a strip of recent runs.
     */
    quiet?: boolean
    /** A bar of zero drawn as a line one pixel high, so an empty category still shows a mark. */
    baseline?: boolean
    /** How far apart bars stand: `tight` draws a histogram's tall bars, nearly touching. */
    gap?: 'tight' | 'normal'
    /** How an area is filled: evenly, fading from its line toward the axis, or not at all, leaving a step line or a radar's outlines. */
    fill?: 'solid' | 'gradient' | 'none'
    /** A heatmap's color scale shown beside the grid. */
    showScale?: boolean
    /** A ring's total written in its middle, with this word under it, such as `runs`; under a gauge's figure, the word alone. */
    total?: string
    /** A scatter's axes, or a line's, an area's or a step's value axis, fitted to the figures rather than starting at zero. */
    fit?: boolean
    /**
     * The least step between the value axis' ticks, such as 1 for counts, so a small range of whole
     * figures (0 to 1) ticks at 0 and 1, never at 0.2 and 0.4. The dashboard panels set it from their
     * `decimals`: one step of the last place written.
     */
    minStep?: number
    /**
     * How many bins a histogram splits its numbers into, or how wide each is; with `start` and
     * `count` too, the edges themselves, as `ChartGrid` gives each of its charts so they bin alike.
     */
    bins?: number | HistogramBins
    /** Steps along the value axis: a gauge's thresholds, a bullet's qualitative bands. */
    steps?: readonly ChartStep[]
    /** Where the value axis starts, for a kind that fixes it, such as a gauge's dial. */
    min?: number
    /** Where the value axis ends, for a kind that fixes it, such as a gauge's dial. */
    max?: number
    /** The words a chart writes itself, in tooltips and legends. */
    words?: Partial<ChartWords>
    /** The fields from the outermost in, for a kind that nests (boxes, rings) or flows through stages. */
    path?: readonly string[]
    /**
     * How a gauge draws its figure: `arc` (the default) fills an open dial, `ring` a full circle,
     * `half` a half circle low enough for a stat tile, `bands` points at the figure over an arc in its
     * steps' colors, and `needle` swings a needle over a scale with ticks.
     */
    dial?: GaugeDial
    /**
     * Whether a linked chart's panels share one value scale, so a panel's height compares with the
     * others': `shared` by default where `series` splits one measure into panels, `own` by default
     * where each panel is a `y` field of its own, as rain in millimeters beside flow in cubic meters.
     */
    scales?: 'shared' | 'own'
    /** How each panel of a linked chart is drawn, by the name of its `y` field or series. */
    panels?: Readonly<Record<string, LinkedPanel>>
    /**
     * The part of a linked chart's shared axis in view at first: from and to in percent of it, such
     * as `[60, 100]`, or the first and last category in view, such as `['Aug 1', 'Aug 31']`.
     */
    zoom?: readonly [number, number] | readonly [string, string]
    /**
     * The stack each series joins, by its name: series that share one are drawn on top of each
     * other, and a series named in none stands alone, or joins the one stack `stack` draws.
     */
    stacks?: Readonly<Record<string, string>>
    /** Series drawn as a thin dashed line with no area or points: a reference, such as a target or the period before. */
    dashed?: readonly string[]
    /** How a two-axis chart draws each series or `y` field, by its name: bars or a line, on the left axis or the right. */
    layers?: Readonly<Record<string, ChartLayer>>
    /**
     * A two-axis chart's value axes: each one's name, unit, format and range. A chart of one value
     * axis writes its ticks with the unit of `left` in place of the spec's, whichever way the axis runs.
     */
    axes?: Readonly<{ left?: ChartAxis; right?: ChartAxis }>
    /** Where each spoke of a radar ends, by its category's name, in place of the one scale `max` sets. */
    rims?: Readonly<Record<string, number>>
    /** A radar's rings drawn as circles rather than polygons. */
    round?: boolean
    /** How many rings a radar's scale is drawn with; 4 by default. */
    levels?: number
    /**
     * The color tokens a heatmap's scale runs through: one shades from the card to it, several are
     * stepped through in turn. `colors.value` or the palette's first by default.
     */
    scale?: string | readonly string[]
    /** A gauge's figure written at the small figure size, for a dial in a small box. */
    small?: boolean
    /**
     * A fan's bands from the outermost in, each from its `low` field to its `high` field, such as
     * `[{ low: 'q10', high: 'q90' }, { low: 'q25', high: 'q75' }]`.
     */
    bands?: readonly ChartBand[]
    /** The field drawn as dots, not a line: a fan's observed truth against its forecast. */
    points?: string
    /** The field drawn as a solid line on the rows before a fan's forecast starts: what came before. */
    history?: string
    /**
     * Whether a fan's median is drawn from the last `history` figure before the forecast, so history
     * and forecast read as one line; true by default, false leaves the median starting on its own.
     */
    bridge?: boolean
    /** Lines down the chart at categories of `x`, each dashed and labeled: where a forecast starts, a release. */
    marks?: readonly ChartMark[]
    /**
     * Lines across the chart at values, each dashed with its value written at its end: a target or a
     * reference. The value axis reaches each, where it is above or below every figure.
     */
    targets?: readonly ChartTarget[]
    /**
     * The fields a candlestick chart reads each category's open, high, low and close from, and its
     * volume, drawn as bars in a panel under the candles; `style` draws plain bars with ticks for
     * open and close in place of candles.
     */
    ohlc?: ChartOhlc
    /** Moving averages a candlestick chart draws over its closes, each a line over this many categories, such as `[5, 20]`. */
    averages?: readonly number[]
}

/** Which fields a candlestick chart reads; see `ChartSpec.ohlc`. */
export interface ChartOhlc {
    /** The field of the figure a category opens at. */
    open: string
    /** The field of its highest figure. */
    high: string
    /** The field of its lowest figure. */
    low: string
    /** The field of the figure it closes at. */
    close: string
    /** The field of its volume, drawn as bars in a panel under the candles; none by default. */
    volume?: string
    /** Candles with a body from open to close (the default), or bars with a tick left at the open and right at the close. */
    style?: 'candles' | 'bars'
}

/** One band of a fan; see `ChartSpec.bands`. */
export interface ChartBand {
    /** The field the band starts at. */
    low: string
    /** The field the band ends at. */
    high: string
    /** What the band is called in the legend and tooltip; the fields' figures by default, `10-90` for `q10` and `q90`. */
    label?: string
}

/** A line down the chart at one category; see `ChartSpec.marks`. */
export interface ChartMark {
    /** The category of `x` it stands at. */
    x: string
    /** What it marks, written at its top. */
    label?: string
    /** A color token; the muted foreground by default. */
    color?: string
}

/** A line across the chart at one value; see `ChartSpec.targets`. */
export interface ChartTarget {
    value: number
    /** What it is, written before its value at its end, such as Target. */
    label?: string
    /** A color token; the muted foreground by default. */
    color?: string
}

/** How a two-axis chart draws one series; see `ChartSpec.layers`. */
export interface ChartLayer {
    /** Bars or a line; the first series is bars and the rest lines by default. */
    mark?: 'bar' | 'line'
    /** The value axis it is measured on; the first series is on the left and the rest on the right by default. */
    axis?: 'left' | 'right'
}

/** One value axis of a two-axis chart; see `ChartSpec.axes`. */
export interface ChartAxis {
    /** What the axis measures, written over it. */
    name?: string
    /** A unit written after its ticks and figures, in place of the spec's, where it has no `format` of its own. */
    unit?: string
    /** How its figures are written in tooltips and, short, on its ticks, unit and all, in place of the spec's `format`. */
    format?: (value: number) => string
    /** The least step between its ticks, in place of the spec's `minStep`. */
    minStep?: number
    min?: number
    max?: number
}

/** The shapes a gauge's dial takes; see `ChartSpec.dial`. */
export type GaugeDial = 'arc' | 'ring' | 'half' | 'bands' | 'needle'

/** How one panel of a linked chart is drawn. */
export interface LinkedPanel {
    /** Bars, a line, or a line with the area under it filled; a line by default. */
    mark?: 'bar' | 'line' | 'area'
    /** The panel hangs from its top: its value axis runs down from zero, as rainfall hangs over a river's flow. */
    hang?: boolean
    /** The panel's share of the height against the others', 1 by default, so a panel of 2 is twice as tall as one of 1. */
    weight?: number
}

/**
 * Builds a kind's ECharts option from the spec and the theme's look. `hidden` names what the
 * frame's legend hides, for a kind whose legend lists what ECharts cannot hide by a series' name.
 */
export type ChartBuilder = (spec: ChartSpec, look: ChartLook, hidden?: ReadonlySet<string>) => EChartsCoreOption

/** A kind of chart: `build` draws it. What a frame's legend lists for it is in `LEGENDS`, apart, so a legend loads no builder. */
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
 * One step of a scale, from its `value` up to the next step's: a gauge's threshold or a bullet's
 * band. The first step's `value` is ignored, so it starts where the axis starts.
 */
export interface ChartStep {
    value?: number
    /** A color token; a bullet's bands without one are shades of gray, darkest first. */
    color?: string
    /** What the step means, such as `Poor`, shown in the legend. */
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
