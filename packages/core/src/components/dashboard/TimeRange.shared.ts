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

/** A moment's day at midnight on the wall clock. */
const dayOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

/** A day moved by whole days on the wall clock, the same at a change to or from summer time. */
const addDays = (day: Date, days: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days)

/** How many days a span touches, its first and last day each counted whole: 1 for a span within one day. */
export function daysSpanned(from: Date, to: Date): number {
    return Math.round((dayOf(to).getTime() - dayOf(from).getTime()) / 86_400_000) + 1
}

/** The days a custom range may cover: from `min` to `max`, and at most `maxDays` of them. */
export interface RangeLimits {
    min?: Date
    max?: Date
    maxDays?: number
}

/** Whether a span keeps to the limits: no day before `min` or after `max`, and no more than `maxDays` days. */
export function rangeFits(from: Date, to: Date, { min, max, maxDays }: RangeLimits): boolean {
    if (min !== undefined && dayOf(from) < dayOf(min)) return false
    if (max !== undefined && dayOf(to) > dayOf(max)) return false
    return maxDays === undefined || daysSpanned(from, to) <= maxDays
}

/**
 * The days the calendar turns off: those before `min` and after `max`, and, once a range's first day
 * is picked alone, every day further from it than `maxDays` reach, on either side.
 */
export function closedDays(start: Date | undefined, { min, max, maxDays }: RangeLimits): ({ before: Date } | { after: Date })[] {
    const closed: ({ before: Date } | { after: Date })[] = []
    if (min !== undefined) closed.push({ before: dayOf(min) })
    if (max !== undefined) closed.push({ after: dayOf(max) })
    if (start !== undefined && maxDays !== undefined && maxDays >= 1) {
        closed.push({ before: addDays(start, 1 - maxDays) }, { after: addDays(start, maxDays - 1) })
    }
    return closed
}

/** The default presets' spans: what each names, and how many days it reaches back. */
export const PRESET_SPANS: Readonly<Record<string, readonly [word: 'lastHours' | 'lastDays', count: number, days: number]>> = {
    '1h': ['lastHours', 1, 1 / 24],
    '24h': ['lastHours', 24, 1],
    '7d': ['lastDays', 7, 7],
    '30d': ['lastDays', 30, 30],
    '90d': ['lastDays', 90, 90],
}

/**
 * How many days a preset covers: an absolute one's days from `from` to `to`, both counted whole, a
 * relative one's own `days`, a default preset's span, or unknown.
 */
export function presetDays(preset: RangePreset): number | undefined {
    if (preset.from !== undefined && preset.to !== undefined) return daysSpanned(preset.from, preset.to)
    return preset.days ?? (DEFAULT_PRESETS.includes(preset) ? PRESET_SPANS[preset.id]?.[2] : undefined)
}

/**
 * The days a preset covers, each counted whole: an absolute preset's own `from` to `to`; a relative
 * one's days (a part of one counting as its day) ending on `today`, or on `max` where that falls
 * before today, so it reaches no day after `max`. Unknown for a relative preset whose days are not
 * known. Its ends are days at midnight, as a custom range of whole days, so an app can resolve a
 * preset the picker applied to the same days it measured.
 */
export function presetSpan(preset: RangePreset, today: Date, max?: Date): { from: Date; to: Date } | undefined {
    if (preset.from !== undefined && preset.to !== undefined) return { from: dayOf(preset.from), to: dayOf(preset.to) }
    const days = presetDays(preset)
    if (days === undefined) return undefined
    const end = max !== undefined && dayOf(max) < dayOf(today) ? dayOf(max) : dayOf(today)
    return { from: addDays(end, 1 - Math.max(1, Math.ceil(days))), to: end }
}

/**
 * Whether a preset keeps to the limits, measured by the days it covers (`presetSpan`): none before
 * `min` or after `max`, and no more than `maxDays`. One whose days are unknown is taken to keep to them.
 */
export function presetFits(preset: RangePreset, today: Date, limits: RangeLimits): boolean {
    const span = presetSpan(preset, today, limits.max)
    return span === undefined || rangeFits(span.from, span.to, limits)
}

export const TIME_RANGE_WORDS: Omit<TimeRangeWords, 'range'> = {
    custom: 'Custom range',
    apply: 'Apply',
    start: 'Start time',
    end: 'End time',
    between: (from, to) => `${from} to ${to}`,
    lastHours: (count) => (count === 1 ? 'Last hour' : `Last ${writeCount(count)} hours`),
    lastDays: (count) => (count === 1 ? 'Last day' : `Last ${writeCount(count)} days`),
    longest: (count) => (count === 1 ? 'At most 1 day' : `At most ${writeCount(count)} days`),
}

/** Where a catalog holds a time range picker's words, and the arguments its phrases name; `range` writes a span in the locale. */
export const TIME_RANGE_PART: WordsPart<Omit<TimeRangeWords, 'range'>> = {
    id: 'timeRange',
    words: TIME_RANGE_WORDS,
    args: { between: 'from to', lastHours: 'count', lastDays: 'count', longest: 'count' },
}

/** A time range picker's phrases as ICU messages in English, for the catalog. */
export const TIME_RANGE_MESSAGES: WordMessages<Omit<TimeRangeWords, 'range'>> = {
    between: '{from} to {to}',
    lastHours: '{count, plural, one {Last hour} other {Last # hours}}',
    lastDays: '{count, plural, one {Last day} other {Last # days}}',
    longest: '{count, plural, one {At most # day} other {At most # days}}',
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
