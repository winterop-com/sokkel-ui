import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

/** One category of a categorical scale: the value that it matches, its name and its color. */
export interface ScaleCategory {
    value: string | number
    label: string
    /** Any CSS color, which can be a token. */
    color: string
}

/** Values that match named categories, each with its own color. */
export interface CategoricalScale {
    kind: 'categorical'
    categories: ScaleCategory[]
}

/**
 * Numbers in classes, with breaks in ascending order. A value below `breaks[0]` has the first color, and a
 * value at or above the last break has the last color. Thus there is one more color than breaks.
 */
export interface SequentialScale {
    kind: 'sequential'
    breaks: number[]
    colors: string[]
    format: (value: number) => string
}

/** A sequential scale whose colors go from a neutral midpoint to two different hues. */
export interface DivergingScale {
    kind: 'diverging'
    breaks: number[]
    colors: string[]
    midpoint: number
    format: (value: number) => string
}

export type ColorScale = CategoricalScale | SequentialScale | DivergingScale

/** The background of an area without a value, below the hatch. */
export const NO_DATA_COLOR = 'var(--muted)'

/** The color of the hatch on an area without a value. */
export const NO_DATA_HATCH = 'color-mix(in oklab, var(--muted-foreground) 55%, var(--muted))'

/** The no-data hatch as a CSS background, the same as the pattern on the map. */
export const NO_DATA_BACKGROUND = `repeating-linear-gradient(135deg, ${NO_DATA_HATCH} 0 1px, transparent 1px 4px), ${NO_DATA_COLOR}`

/** The color of a point without a value. */
export const NO_DATA_POINT_COLOR = 'color-mix(in oklab, var(--muted-foreground) 60%, var(--card))'

/** The color of the selected feature. It has its own hue, different from all data colors. */
export const SELECTION_COLOR = 'var(--map-selection)'

/** The color of the things that are highlighted with the selection, such as the areas and points below it. */
export const HIGHLIGHT_COLOR = 'var(--map-highlight)'

/** The color for the fill of plain areas, and for the line between them. */
export const AREA_COLOR = 'var(--muted-foreground)'
export const AREA_LINE = 'color-mix(in oklab, var(--muted-foreground) 70%, var(--card))'

/** The opacity of a plain area's fill for each emphasis, on top of the things below it. */
export const AREA_FILL = { selected: 0.3, highlighted: 0.16, plain: 0.07 } as const

/** One emphasis in a legend: the fill on the card and the edge around it. */
export interface Emphasis {
    color: string
    edge: string
}

const over = (color: string, share: number) => `color-mix(in oklab, ${color} ${Math.round(share * 100)}%, var(--card))`

/**
 * The look of the selected area, the highlighted areas and the other areas with plain boundaries. Use it for
 * the `entries` of a `MapLegend`, so that they have the same colors as the map.
 */
export const AREA_EMPHASIS: Record<'selected' | 'highlighted' | 'plain', Emphasis> = {
    selected: { color: over(SELECTION_COLOR, AREA_FILL.selected), edge: SELECTION_COLOR },
    highlighted: { color: over(HIGHLIGHT_COLOR, AREA_FILL.highlighted), edge: HIGHLIGHT_COLOR },
    plain: { color: over(AREA_COLOR, AREA_FILL.plain), edge: AREA_LINE },
}

/** The categorical colors, in the order in which the categories use them. */
export const CATEGORY_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

const NUMBERS = new Map<string, (value: number) => string>()

/** A scale's values written in a locale, to a tenth at most. */
function defaultFormat(locale = 'en-US'): (value: number) => string {
    let found = NUMBERS.get(locale)
    if (found === undefined) {
        const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
        found = (value) => number.format(value)
        NUMBERS.set(locale, found)
    }
    return found
}

/**
 * A step `t` from 0 to 1 along a ramp of one hue: from near the card color, through the hue, and
 * on toward the foreground, so a higher class always stands further from the ground in both schemes.
 */
function ramp(hue: string, t: number): string {
    if (t <= 0.7) return `color-mix(in oklab, ${hue} ${Math.round(26 + (74 * t) / 0.7)}%, var(--card))`
    return `color-mix(in oklab, ${hue}, var(--foreground) ${Math.round((35 * (t - 0.7)) / 0.3)}%)`
}

/** The class a diverging scale centers on. */
const NEUTRAL = 'color-mix(in oklab, var(--muted-foreground) 36%, var(--card))'

/** A categorical scale. A category without a color gets the next chart color. */
export function categoricalScale(categories: (Omit<ScaleCategory, 'color'> & { color?: string })[]): CategoricalScale {
    return {
        kind: 'categorical',
        categories: categories.map((category, index) => ({
            ...category,
            color: category.color ?? CATEGORY_COLORS[index % CATEGORY_COLORS.length],
        })),
    }
}

/**
 * A sequential scale with breaks in ascending order. Its colors are a ramp in one hue (the default is a chart
 * token). `colors` gives one color for each class in place of the ramp, such as the good, warning and
 * critical steps of a threshold scale.
 */
export function sequentialScale({
    breaks,
    hue = 'var(--chart-2)',
    colors,
    locale,
    format = defaultFormat(locale),
}: {
    breaks: number[]
    hue?: string
    /** One color for each class, in place of the ramp. There must be one more color than breaks. */
    colors?: string[]
    /** The locale of the breaks when there is no `format`. The default is `en-US`. `useLocale()` gives the locale of the app. */
    locale?: string
    format?: (value: number) => string
}): SequentialScale {
    const count = breaks.length + 1
    if (colors !== undefined && colors.length !== count) throw new Error(`A scale of ${count} classes needs ${count} colors.`)
    return {
        kind: 'sequential',
        breaks,
        colors: colors ?? Array.from({ length: count }, (_, index) => ramp(hue, count === 1 ? 1 : index / (count - 1))),
        format,
    }
}

/**
 * A diverging scale with breaks in ascending order. The classes below the midpoint are a ramp in `low`, and
 * the classes above it are a ramp in `high`. A class that contains the midpoint is neutral.
 */
export function divergingScale({
    breaks,
    midpoint = 0,
    low = 'var(--chart-2)',
    high = 'var(--chart-5)',
    locale,
    format = defaultFormat(locale),
}: {
    breaks: number[]
    midpoint?: number
    low?: string
    high?: string
    /** The locale of the breaks when there is no `format`. The default is `en-US`. `useLocale()` gives the locale of the app. */
    locale?: string
    format?: (value: number) => string
}): DivergingScale {
    const count = breaks.length + 1
    const lower = (index: number) => (index === 0 ? -Infinity : breaks[index - 1])
    const upper = (index: number) => (index === count - 1 ? Infinity : breaks[index])
    const below = Array.from({ length: count }, (_, index) => index).filter((index) => upper(index) <= midpoint)
    const above = Array.from({ length: count }, (_, index) => index).filter((index) => lower(index) >= midpoint)
    const colors = Array.from({ length: count }, (_, index) => {
        const side = below.indexOf(index)
        if (side !== -1) return ramp(low, 0.25 + (0.75 * (below.length - side)) / below.length)
        const across = above.indexOf(index)
        if (across !== -1) return ramp(high, 0.25 + (0.75 * (across + 1)) / above.length)
        return NEUTRAL
    })
    return { kind: 'diverging', breaks, colors, midpoint, format }
}

/** The class of a value, or null for no data. */
export function classOf(scale: ColorScale, value: unknown): number | null {
    if (value === null || value === undefined) return null
    if (scale.kind === 'categorical') {
        const index = scale.categories.findIndex((category) => category.value === value)
        return index === -1 ? null : index
    }
    if (typeof value !== 'number' || Number.isNaN(value)) return null
    let index = 0
    while (index < scale.breaks.length && value >= scale.breaks[index]) index += 1
    return index
}

/** The colors of all classes of a scale, in the order of the classes. */
export function scaleColors(scale: ColorScale): string[] {
    return scale.kind === 'categorical' ? scale.categories.map((category) => category.color) : scale.colors
}

/** The color of a value, or null for no data. */
export function colorOf(scale: ColorScale, value: unknown): string | null {
    const index = classOf(scale, value)
    return index === null ? null : scaleColors(scale)[index]
}

/** The number of values in each class, in the order of the classes, and the number without data. */
export function classCounts(scale: ColorScale, values: readonly unknown[]): { counts: number[]; noData: number } {
    const counts = scaleColors(scale).map(() => 0)
    let noData = 0
    for (const value of values) {
        const index = classOf(scale, value)
        if (index === null) noData += 1
        else counts[index] += 1
    }
    return { counts, noData }
}

/**
 * The words for the classes of a scale. They are for the single class of a scale without breaks, and for the
 * text before the first break and after the last.
 */
export interface ClassWords {
    all: string
    below: string
    above: string
}

export const CLASS_WORDS: ClassWords = { all: 'All values', below: 'Below', above: 'and above' }

/** Where a catalog holds the words a scale's classes are written in. */
export const CLASS_PART: WordsPart<ClassWords> = { id: 'class', words: CLASS_WORDS }

/** The text of each class: "Below 200", "200 – 260", "380 and above", or the label of a category. */
export function classLabels(scale: ColorScale, words?: Partial<ClassWords>): string[] {
    if (scale.kind === 'categorical') return scale.categories.map((category) => category.label)
    const said = { ...CLASS_WORDS, ...words }
    const { breaks, format } = scale
    if (breaks.length === 0) return [said.all]
    return [
        `${said.below} ${format(breaks[0])}`,
        ...breaks.slice(1).map((value, index) => `${format(breaks[index])} – ${format(value)}`),
        `${format(breaks[breaks.length - 1])} ${said.above}`,
    ]
}
