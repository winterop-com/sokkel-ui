import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { Filter } from '../lib/filters'
import { saidOptions } from './FilterChip.shared'
import type { FilterBarWords, FilterField } from './FilterBar'

const days = new Map<string, Intl.DateTimeFormat>()

/** A number typed as text, written in the format of a locale with its unit. Text that is not a number is returned unchanged. */
export function sayNumber(value: string, unit: string | undefined, locale: string): string {
    const number = Number(value)
    const said = value.trim() !== '' && Number.isFinite(number) ? number.toLocaleString(locale) : value
    return unit === undefined ? said : `${said} ${unit}`
}

/** A day (`YYYY-MM-DD`) written in a locale as its month and day: `Nov 2`. Text that is not a day is returned unchanged. */
export function sayDate(value: string, locale: string): string {
    const [year, month, day] = value.split('-').map(Number)
    if (year === undefined || month === undefined || day === undefined || [year, month, day].some(Number.isNaN)) return value
    let format = days.get(locale)
    if (format === undefined) {
        format = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
        days.set(locale, format)
    }
    return format.format(new Date(year, month - 1, day))
}

export const FILTER_BAR_WORDS: FilterBarWords = {
    add: 'Filter',
    addMore: 'Add filter',
    fields: 'Filter by',
    noField: 'No field matches.',
    clear: 'Clear all',
    remove: (field) => `Remove ${field}`,
    label: 'Filters',
    operators: {
        is: 'is',
        isNot: 'is not',
        contains: 'contains',
        oneOf: 'is any of',
        noneOf: 'is none of',
        between: 'between',
        atLeast: 'at least',
        atMost: 'at most',
        after: 'after',
        before: 'before',
    },
    operator: 'Compare',
    value: 'Value',
    from: 'From',
    to: 'To',
    since: 'from',
    until: 'until',
    search: 'Search',
    empty: 'Nothing matches.',
    more: (count) => `+${writeCount(count)}`,
    number: (value, unit) => sayNumber(value, unit, 'en-US'),
    date: (value) => sayDate(value, 'en-US'),
    range: (from, to) => `${from} – ${to}`,
}

/**
 * Where a catalog holds a filter bar's words, and the arguments its phrases name. `number` and
 * `date` write values in the locale unless they are given.
 */
export const FILTER_BAR_PART: WordsPart<FilterBarWords> = {
    id: 'filterBar',
    words: FILTER_BAR_WORDS,
    args: { remove: 'field', more: 'count', range: 'from to' },
}

/** A filter bar's phrases as ICU messages in English, for the catalog. */
export const FILTER_BAR_MESSAGES: WordMessages<FilterBarWords> = {
    remove: 'Remove {field}',
    more: '+{count}',
    number: null,
    date: null,
    range: '{from} – {to}',
}

/** The text of a filter on its chip: the operator in the quiet ink, then its value. */
export function saidFilter<T>(
    filter: Filter,
    field: FilterField<T>,
    words: FilterBarWords = FILTER_BAR_WORDS,
): { operator: string; value: string } {
    const one = (value: string) =>
        field.format?.(value) ??
        (field.type === 'date' ? words.date(value) : field.type === 'number' ? words.number(value, field.unit) : value)
    const chosen = filter.values.filter((value) => value !== '')
    switch (filter.operator) {
        case 'oneOf':
        case 'noneOf': {
            const value = saidOptions(field.options ?? chosen.map((each) => ({ value: each })), chosen, words.more) ?? ''
            const single = chosen.length === 1
            const operator = filter.operator === 'oneOf' ? (single ? 'is' : 'oneOf') : single ? 'isNot' : 'noneOf'
            return { operator: words.operators[operator], value }
        }
        case 'between': {
            const [from = '', to = ''] = filter.values.map((value) => value.trim())
            if (from !== '' && to !== '') {
                // A number range says its unit once, at its end.
                const ends = field.type === 'number' && field.format === undefined ? [words.number(from), one(to)] : [one(from), one(to)]
                return { operator: '', value: words.range(ends[0], ends[1]) }
            }
            const date = field.type === 'date'
            if (from !== '') return { operator: date ? words.since : words.operators.atLeast, value: one(from) }
            return { operator: date ? words.until : words.operators.atMost, value: to === '' ? '' : one(to) }
        }
        default:
            return { operator: words.operators[filter.operator], value: chosen[0] === undefined ? '' : one(chosen[0]) }
    }
}
