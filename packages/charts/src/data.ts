import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

/** One row of the data for a chart: a record of named fields, as in a table. */
export type Row = Readonly<Record<string, unknown>>

/** How to combine the values in one place into one figure. */
export type Aggregate = 'sum' | 'count' | 'avg' | 'min' | 'max' | 'median' | 'p90'

/** The value of a field as a number, or null when it is missing or not a number. */
export function numberOf(value: unknown): number | null {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null
    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value)
        return Number.isFinite(parsed) ? parsed : null
    }
    return null
}

const two = (value: number) => String(value).padStart(2, '0')

/**
 * A date by its local calendar, as the reader's clock reads it: `YYYY-MM-DD` at midnight, and with
 * its time after it otherwise, `YYYY-MM-DD HH:MM`, seconds too where it has them.
 */
function dateLabel(date: Date): string {
    const day = `${String(date.getFullYear()).padStart(4, '0')}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
    const [hours, minutes, seconds] = [date.getHours(), date.getMinutes(), date.getSeconds()]
    if (hours === 0 && minutes === 0 && seconds === 0) return day
    return `${day} ${two(hours)}:${two(minutes)}${seconds === 0 ? '' : `:${two(seconds)}`}`
}

/**
 * The value of a field as a label, for the name of a category, a series or a slice. A date shows its
 * local day, and its time when that is not midnight.
 */
export function labelOf(value: unknown): string {
    if (value === null || value === undefined) return ''
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : dateLabel(value)
    return String(value)
}

/**
 * The minimum and maximum of some numbers, or null when there are none. This is a loop, because a
 * spread into `Math.min` fails for lack of stack from about 125,000 values.
 */
export function extent(values: Iterable<number>): [number, number] | null {
    let low = Infinity
    let high = -Infinity
    for (const value of values) {
        if (value < low) low = value
        if (value > high) high = value
    }
    return low > high ? null : [low, high]
}

/** The value at a fraction of the way through sorted numbers. Between two numbers, it interpolates. */
export function quantile(sorted: readonly number[], at: number): number | null {
    if (sorted.length === 0) return null
    const index = (sorted.length - 1) * at
    const low = Math.floor(index)
    const high = Math.ceil(index)
    return sorted[low] + (sorted[high] - sorted[low]) * (index - low)
}

/** Combines the values into one figure. `count` counts them, and every other method needs a minimum of one value. */
export function aggregate(values: readonly number[], how: Aggregate): number | null {
    if (how === 'count') return values.length
    if (values.length === 0) return null
    if (how === 'sum') return values.reduce((sum, value) => sum + value, 0)
    if (how === 'avg') return values.reduce((sum, value) => sum + value, 0) / values.length
    if (how === 'min') return (extent(values) as [number, number])[0]
    if (how === 'max') return (extent(values) as [number, number])[1]
    const sorted = [...values].sort((a, b) => a - b)
    return quantile(sorted, how === 'median' ? 0.5 : 0.9)
}

/**
 * The different labels of a field, in the order of the rows. The labels that `order` names come
 * first, in that order.
 */
export function distinct(rows: readonly Row[], field: string, order?: readonly string[]): string[] {
    const seen = new Set<string>()
    for (const row of rows) seen.add(labelOf(row[field]))
    const found = [...seen]
    if (order === undefined) return found
    return [...order.filter((name) => seen.has(name)), ...found.filter((name) => !order.includes(name))]
}

/** One series of figures with its name, one figure for each category. */
export interface Series {
    name: string
    values: (number | null)[]
}

/** The data of a chart of categories: the categories along one axis, and series with a figure for each category. */
export interface Pivot {
    categories: string[]
    series: Series[]
}

/** How to change rows into categories and series. */
export interface PivotSpec {
    rows: readonly Row[]
    /** The field with the labels for the categories. */
    x: string
    /** The field, or fields, with the numbers. Without it, the function counts the rows. */
    y?: string | readonly string[]
    /** The field with the labels that split the rows into series. */
    series?: string
    /** How to combine the values of each group, or one method for each `y` field in order. */
    aggregate?: Aggregate | readonly Aggregate[]
    /** The categories that come first, in this order. The others follow in the order of the rows. */
    order?: readonly string[]
    /** The series that come first, in this order. The others follow. */
    seriesOrder?: readonly string[]
    /** The name of the only series when the function counts the rows. The default is `PIVOT_WORDS.count` (`Count`). */
    count?: string
}

/** The words of a pivot: the name of the only series when it counts the rows, unless the app gives `count`. */
export interface PivotWords {
    count: string
}

export const PIVOT_WORDS: PivotWords = { count: 'Count' }

/** Where a catalog holds a pivot's words. */
export const PIVOT_PART: WordsPart<PivotWords> = { id: 'pivot', words: PIVOT_WORDS }

/**
 * How to combine the `index`th `y` field. If `how` has one method for each field, it is that field's
 * method. The default is the sum.
 */
export function aggregateAt(how: Aggregate | readonly Aggregate[] | undefined, index: number): Aggregate {
    if (how === undefined) return 'sum'
    if (typeof how === 'string') return how
    return (how as readonly Aggregate[])[index] ?? 'sum'
}

/**
 * Groups the rows by category, and by series when `series` names a field. `aggregate` combines the
 * `y` values of each group. The default is the sum with a `y`, and the count without one. With more
 * than one `y` field, each field is a series. Each can have its own method when `aggregate` has one
 * for each field.
 */
export function pivot({ rows, x, y, series, aggregate: how, order, seriesOrder, count = PIVOT_WORDS.count }: PivotSpec): Pivot {
    const categories = distinct(rows, x, order)
    const fields = y === undefined ? [] : typeof y === 'string' ? [y] : [...y]
    // A category the order names more than once has a place for each: its nth row goes to its nth place, and any past the last join that one.
    const places = new Map<string, number[]>()
    categories.forEach((name, index) => {
        const held = places.get(name)
        if (held === undefined) places.set(name, [index])
        else held.push(index)
    })
    const collect = (pick: (row: Row) => boolean, field: string | undefined, combine: Aggregate = 'sum'): (number | null)[] => {
        const buckets: number[][] = categories.map(() => [])
        const seen = new Map<string, number>()
        for (const row of rows) {
            if (!pick(row)) continue
            const name = labelOf(row[x])
            const at = places.get(name)
            if (at === undefined) continue
            const times = seen.get(name) ?? 0
            seen.set(name, times + 1)
            const index = at[Math.min(times, at.length - 1)]
            if (field === undefined) buckets[index].push(1)
            else {
                const value = numberOf(row[field])
                if (value !== null) buckets[index].push(value)
            }
        }
        return buckets.map((bucket) => aggregate(bucket, field === undefined ? 'count' : combine))
    }
    if (series !== undefined) {
        const field = fields[0]
        return {
            categories,
            series: distinct(rows, series, seriesOrder).map((name) => ({
                name,
                values: collect((row) => labelOf(row[series]) === name, field, aggregateAt(how, 0)),
            })),
        }
    }
    if (fields.length === 0) return { categories, series: [{ name: count, values: collect(() => true, undefined) }] }
    return {
        categories,
        series: fields.map((field, index) => ({ name: field, values: collect(() => true, field, aggregateAt(how, index)) })),
    }
}

/**
 * The figures of each category as shares of the total of that category, in percent. The total is the
 * sum of the sizes without their signs, and a negative figure gives a negative share. Thus no share
 * is more than 100.
 */
export function asShares(series: readonly Series[]): Series[] {
    const totals = series[0]?.values.map((_, index) => series.reduce((sum, entry) => sum + Math.abs(entry.values[index] ?? 0), 0)) ?? []
    return series.map((entry) => ({
        name: entry.name,
        values: entry.values.map((value, index) => (value === null || totals[index] === 0 ? null : (value / totals[index]) * 100)),
    }))
}

/** Writes a figure for a tooltip or a label in a locale, with grouped thousands and a maximum of two decimals. */
export const formatNumber = (value: number, locale = 'en-US'): string => value.toLocaleString(locale, { maximumFractionDigits: 2 })

const compacts = new Map<string, Intl.NumberFormat>()

/** Writes a figure in a short form for the ticks of an axis in a locale: `1.2K` for 1,200. */
export function formatCompact(value: number, locale = 'en-US'): string {
    let compact = compacts.get(locale)
    if (compact === undefined) {
        compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
        compacts.set(locale, compact)
    }
    return compact.format(value)
}

/**
 * Writes a figure for a tick of a value axis in a locale. From ten up, the form is short: `1.2K` for
 * 1,200. Below ten, it has a maximum of two decimals, so that the ticks of a small range (0.05
 * apart) are always different.
 */
export const formatTick = (value: number, locale = 'en-US'): string =>
    Math.abs(value) < 10 ? formatNumber(value, locale) : formatCompact(value, locale)
