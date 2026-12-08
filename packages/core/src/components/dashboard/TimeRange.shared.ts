import { writeCount } from '../../lib/numbers'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { RangePreset, TimeRangeWords, TimeRangeValue, RefreshWords } from './TimeRange'

export const DEFAULT_PRESETS: RangePreset[] = [
    { id: '1h', label: 'Last hour' },
    { id: '24h', label: 'Last 24 hours' },
    { id: '7d', label: 'Last 7 days' },
    { id: '30d', label: 'Last 30 days' },
    { id: '90d', label: 'Last 90 days' },
]

const atMidnight = (date: Date) => date.getHours() === 0 && date.getMinutes() === 0 && date.getSeconds() === 0

/**
 * A custom range said for a reader: `Oct 3 to Oct 17, 2026`, and with its times where either end is
 * not at midnight, on a 24 or a 12-hour clock: `Oct 3, 09:00 to Oct 17, 2026, 17:30`, or
 * `Oct 3, 2026, 09:00 to 17:30` within one day.
 */
export function rangeLabel(
    from: Date,
    to: Date,
    locale = 'en-US',
    clock: 12 | 24 = 24,
    between: TimeRangeWords['between'] = TIME_RANGE_WORDS.between,
): string {
    const short = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
    const year = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' })
    if (atMidnight(from) && atMidnight(to)) return between(short.format(from), year.format(to))
    const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: clock === 24 ? 'h23' : 'h12' })
    if (from.toDateString() === to.toDateString()) return `${year.format(from)}, ${between(time.format(from), time.format(to))}`
    return between(`${short.format(from)}, ${time.format(from)}`, `${year.format(to)}, ${time.format(to)}`)
}

/** A moment's time of day on the wall clock, `HH:mm`. */
export function timeOfDay(date: Date): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** A day at a time of day, `HH:mm` or `HH:mm:ss`, on the wall clock. */
export function atTime(day: Date, time: string): Date {
    const [hours = 0, minutes = 0, seconds = 0] = time.split(':').map(Number)
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes, seconds)
}

/** Whether two ranges cover the same: the same preset, or a custom span of the same days. */
export function sameRange(a: TimeRangeValue, b: TimeRangeValue): boolean {
    if ('preset' in a || 'preset' in b) return 'preset' in a && 'preset' in b && a.preset === b.preset
    return a.from.getTime() === b.from.getTime() && a.to.getTime() === b.to.getTime()
}

export const TIME_RANGE_WORDS: Omit<TimeRangeWords, 'range'> = {
    custom: 'Custom range',
    apply: 'Apply',
    start: 'Start time',
    end: 'End time',
    between: (from, to) => `${from} to ${to}`,
    lastHours: (count) => (count === 1 ? 'Last hour' : `Last ${writeCount(count)} hours`),
    lastDays: (count) => (count === 1 ? 'Last day' : `Last ${writeCount(count)} days`),
}

/** Where a catalog holds a time range picker's words, and the arguments its phrases name; `range` writes a span in the locale. */
export const TIME_RANGE_PART: WordsPart<Omit<TimeRangeWords, 'range'>> = {
    id: 'timeRange',
    words: TIME_RANGE_WORDS,
    args: { between: 'from to', lastHours: 'count', lastDays: 'count' },
}

/** A time range picker's phrases as ICU messages in English, for the catalog. */
export const TIME_RANGE_MESSAGES: WordMessages<Omit<TimeRangeWords, 'range'>> = {
    between: '{from} to {to}',
    lastHours: '{count, plural, one {Last hour} other {Last # hours}}',
    lastDays: '{count, plural, one {Last day} other {Last # days}}',
}

/** How often a dashboard refreshes itself, in seconds; 0 is never. */
export const REFRESH_INTERVALS = [0, 10, 30, 60, 300] as const

/** An interval in seconds as `seconds` takes it: seconds under a minute, minutes from one. */
export function refreshInterval(seconds: number): [value: number, unit: 'second' | 'minute'] {
    return seconds < 60 ? [seconds, 'second'] : [seconds / 60, 'minute']
}

export const REFRESH_WORDS: RefreshWords = {
    refresh: 'Refresh',
    every: 'Refresh every',
    off: 'Off',
    pause: 'Pause',
    resume: 'Resume',
    seconds: (value, unit) => `${writeCount(value)}${unit === 'minute' ? 'm' : 's'}`,
}

/** Where a catalog holds a refresh control's words. */
export const REFRESH_PART: WordsPart<RefreshWords> = { id: 'refresh', words: REFRESH_WORDS, args: { seconds: 'value unit' } }

/** A refresh control's phrases as ICU messages in English, for the catalog. */
export const REFRESH_MESSAGES: WordMessages<RefreshWords> = {
    seconds: '{unit, select, minute {{value}m} other {{value}s}}',
}
