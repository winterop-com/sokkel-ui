/**
 * Filters on a listing: the value of a `FilterBar`, and the functions that match rows in the
 * browser. A server applies the same filters itself, from the state that the app sends.
 */

/** The type of a field's value, which decides its operators and its editor. */
export type FilterType = 'text' | 'set' | 'number' | 'date'

/**
 * The comparison of a filter. For text, it is `is`, `isNot` or `contains`. For a set, it is `oneOf`
 * or `noneOf`. For a number, it is `between`, `atLeast` or `atMost`. For a date, it is `between`,
 * `after` or `before`.
 */
export type FilterOperator = 'is' | 'isNot' | 'contains' | 'oneOf' | 'noneOf' | 'between' | 'atLeast' | 'atMost' | 'after' | 'before'

/** The operators of each type. A new filter starts with the first one. */
export const FILTER_OPERATORS: Readonly<Record<FilterType, readonly FilterOperator[]>> = {
    text: ['contains', 'is', 'isNot'],
    set: ['oneOf', 'noneOf'],
    number: ['between', 'atLeast', 'atMost'],
    date: ['between', 'after', 'before'],
}

/**
 * One filter: its field, its comparison and its values. The values are strings, so an app can store
 * and send a filter as it is. A number is in plain decimals (`60`), and a date is `YYYY-MM-DD`.
 * `between` holds its two ends, and an empty end is open. A set holds the chosen values.
 */
export interface Filter {
    field: string
    operator: FilterOperator
    values: readonly string[]
}

/** The value of a field in a row, as `filterRows` reads it: text, a number, a date, or the values of a set. */
export type FilterValue = string | number | Date | readonly string[] | null | undefined

/** The information about a field that `filterRows` needs: its id, its type, and how to read it from a row. */
export interface FilterRule<T> {
    id: string
    type: FilterType
    /** Returns the value of the field in a row. A field without it does not filter the rows. */
    value?: (row: T) => FilterValue
}

/** Whether a filter has enough data to filter: a value, one end of a range, or a chosen value. */
export function filterComplete(filter: Filter): boolean {
    const [first = '', second = ''] = filter.values
    switch (filter.operator) {
        case 'oneOf':
        case 'noneOf':
            return filter.values.some((value) => value !== '')
        case 'between':
            return first.trim() !== '' || second.trim() !== ''
        default:
            return first.trim() !== ''
    }
}

/** The filters with enough data to filter. Send these to a server. */
export function activeFilters(filters: readonly Filter[]): Filter[] {
    return filters.filter(filterComplete)
}

/** A number from a filter's value or a row's, or undefined when it is none. */
function numberOf(value: string | number | Date | null | undefined): number | undefined {
    if (value === null || value === undefined || value === '') return undefined
    const number = value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Number(value)
    return Number.isFinite(number) ? number : undefined
}

/**
 * A day as `YYYY-MM-DD`. A date uses the local time, a string gives its first ten characters, and a
 * number is in milliseconds.
 */
export function dayOf(value: string | number | Date | null | undefined): string | undefined {
    if (value === null || value === undefined || value === '') return undefined
    if (typeof value === 'string') return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined
    const date = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(date.getTime())) return undefined
    const pad = (part: number) => String(part).padStart(2, '0')
    return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** A row's value as the strings it holds, for text and sets. */
function textsOf(value: FilterValue): string[] {
    if (value === null || value === undefined) return []
    if (Array.isArray(value)) return value as string[]
    if (value instanceof Date) return [dayOf(value) ?? '']
    return [String(value)]
}

const fold = (text: string) => text.trim().toLocaleLowerCase('en-US')

/**
 * Whether the value of a row passes one filter.
 *
 * - Text compares without the case of the letters.
 * - A set passes `oneOf` when any of its values is chosen.
 * - A number or a day passes a range that includes its ends. `after` and `before` exclude the day
 *   itself.
 * - A value that the range cannot read fails.
 * - A filter without enough data passes everything.
 */
export function matchesFilter(value: FilterValue, filter: Filter, type: FilterType): boolean {
    if (!filterComplete(filter)) return true
    const [first = '', second = ''] = filter.values
    if (type === 'text' || type === 'set') {
        const texts = textsOf(value).map(fold)
        const wanted = filter.values.filter((one) => one !== '').map(fold)
        switch (filter.operator) {
            case 'is':
                return texts.includes(wanted[0])
            case 'isNot':
                return !texts.includes(wanted[0])
            case 'contains':
                return texts.some((text) => text.includes(wanted[0]))
            case 'oneOf':
                return texts.some((text) => wanted.includes(text))
            case 'noneOf':
                return !texts.some((text) => wanted.includes(text))
            default:
                return true
        }
    }
    const read = type === 'date' ? dayOf : numberOf
    const own = read(Array.isArray(value) ? undefined : (value as string | number | Date | null | undefined))
    const from = read(first)
    const to = read(second)
    if (own === undefined) return false
    switch (filter.operator) {
        case 'between':
            return (from === undefined || own >= from) && (to === undefined || own <= to)
        case 'atLeast':
            return from === undefined || own >= from
        case 'atMost':
            return from === undefined || own <= from
        case 'after':
            return from === undefined || own > from
        case 'before':
            return from === undefined || own < from
        case 'is':
            return from === undefined || own === from
        case 'isNot':
            return from === undefined || own !== from
        default:
            return true
    }
}

/**
 * The rows that pass every filter, in their order, for a listing that the browser filters. A filter
 * has no effect if its field is not in the list of the app, or has no `value`.
 */
export function filterRows<T>(rows: readonly T[], filters: readonly Filter[], fields: readonly FilterRule<T>[]): T[] {
    const rules = activeFilters(filters).flatMap((filter) => {
        const field = fields.find((one) => one.id === filter.field)
        const read = field?.value
        return field === undefined || read === undefined ? [] : [{ filter, type: field.type, read }]
    })
    if (rules.length === 0) return [...rows]
    return rows.filter((row) => rules.every((rule) => matchesFilter(rule.read(row), rule.filter, rule.type)))
}

/** A filter as one string that two equal filters share, its set's values in one order. */
function filterKey(filter: Filter): string {
    const set = filter.operator === 'oneOf' || filter.operator === 'noneOf'
    const values = filter.values.map((value) => value.trim())
    return JSON.stringify([filter.field, filter.operator, set ? [...values].filter((value) => value !== '').sort() : values])
}

/** Whether two lists of filters have the same effect. They have the same complete filters, in any order. */
export function sameFilters(a: readonly Filter[], b: readonly Filter[]): boolean {
    const keys = (filters: readonly Filter[]) => activeFilters(filters).map(filterKey).sort()
    const [left, right] = [keys(a), keys(b)]
    return left.length === right.length && left.every((key, index) => key === right[index])
}

/** A new filter on a field, with the first of its operators and no value. */
export function newFilter(field: string, type: FilterType, operators: readonly FilterOperator[] = FILTER_OPERATORS[type]): Filter {
    return { field, operator: operators[0] ?? FILTER_OPERATORS[type][0], values: [] }
}

/**
 * Changes the operator of a filter and keeps the values that still apply:
 *
 * - the chosen values, between the operators of a set
 * - the first end, between a range and a limit
 * - the text, between the text operators
 */
export function withOperator(filter: Filter, operator: FilterOperator): Filter {
    if (operator === filter.operator) return filter
    const range = (one: FilterOperator) => one === 'between'
    if (range(operator) && !range(filter.operator)) return { ...filter, operator, values: [filter.values[0] ?? '', ''] }
    if (!range(operator) && range(filter.operator)) {
        const kept = filter.values.find((value) => value.trim() !== '') ?? ''
        return { ...filter, operator, values: kept === '' ? [] : [kept] }
    }
    return { ...filter, operator }
}
