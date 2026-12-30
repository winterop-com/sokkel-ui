/**
 * Dates and times in the form of the library's fields: ISO strings without a time zone. A date is
 * `YYYY-MM-DD`, and a time is `HH:mm` (or `HH:mm:ss`). A date and time is the two joined by `T`, as
 * `2026-11-09T02:00`. It is a time on the wall clock, in the time zone that the app decides. Each
 * field shows it to a reader in one format, and reads typed text in that format only.
 */

/**
 * The format of a date for a reader: `YYYY`, `MM` and `DD` in their order with the marks between
 * them, as `DD.MM.YYYY` or `MM/DD/YYYY`. `M` and `D` write the month and the day without a zero at
 * the start.
 */
export type DateFormat = string

/** The date format of every field by default. */
export const ISO_DATE: DateFormat = 'YYYY-MM-DD'

/**
 * The format of a time: a clock of 24 or 12 hours, with or without seconds, and the words of the
 * 12-hour clock for before and after noon.
 */
export interface TimeFormat {
    clock?: 12 | 24
    seconds?: boolean
    periods?: readonly [string, string]
}

const TOKENS = /YYYY|MM|M|DD|D/g
const pad = (number: number) => String(number).padStart(2, '0')

/** The number of days in a month, where January is 1. */
export function daysInMonth(year: number, month: number): number {
    return new Date(year, month, 0).getDate()
}

/** Writes a date for a reader in `format`: `2026-11-09` as `09.11.2026`. */
export function formatDate(value: string, format: DateFormat = ISO_DATE): string {
    const [year, month, day] = value.split('-')
    const part: Record<string, string> = { YYYY: year, MM: month, M: String(Number(month)), DD: day, D: String(Number(day)) }
    return format.replace(TOKENS, (token) => part[token])
}

/**
 * Reads the typed date in `text` as `YYYY-MM-DD`, or returns null when it is not a date. The year,
 * month and day are in the order of the format, with `- . /` or spaces between them, or as eight
 * digits together. If the year is first, the order is always year, month, day, so an ISO date from a
 * paste is always read. The year must have four digits, and the day must be in its month.
 */
export function readDate(text: string, format: DateFormat = ISO_DATE): string | null {
    const typed = text.trim()
    const order = [...format.matchAll(TOKENS)].map((match) => match[0][0])
    let parts: string[]
    if (/^\d{8}$/.test(typed)) {
        let at = 0
        parts = order.map((part) => {
            const width = part === 'Y' ? 4 : 2
            at += width
            return typed.slice(at - width, at)
        })
    } else if (/^\d+([-./\s]+\d+){2}$/.test(typed)) {
        parts = typed.split(/[-./\s]+/)
    } else return null
    const by: Record<string, string> = parts[0].length === 4 ? { Y: parts[0], M: parts[1], D: parts[2] } : {}
    if (parts[0].length !== 4) order.forEach((part, index) => (by[part] = parts[index]))
    if (by.Y?.length !== 4 || by.M === undefined || by.D === undefined || by.M.length > 2 || by.D.length > 2) return null
    const [year, month, day] = [Number(by.Y), Number(by.M), Number(by.D)]
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null
    return `${by.Y}-${pad(month)}-${pad(day)}`
}

/** Writes a time for a reader: `14:30`, or `2:30 PM` on a 12-hour clock. */
export function formatTime(value: string, { clock = 24, seconds = false, periods = ['AM', 'PM'] }: TimeFormat = {}): string {
    const [hours, minutes, secs = '00'] = value.split(':')
    const tail = seconds ? `:${secs}` : ''
    if (clock === 24) return `${hours}:${minutes}${tail}`
    const hour = Number(hours)
    return `${String(hour % 12 === 0 ? 12 : hour % 12)}:${minutes}${tail} ${periods[hour < 12 ? 0 : 1]}`
}

/**
 * Reads the typed time in `text` as `HH:mm` (`HH:mm:ss` with `seconds`), or returns null when it is
 * not a time. Hours, minutes and seconds have `:` or `.` between them, or are digits together
 * (`930`, `0930`). Minutes and seconds must have two digits.
 *
 * With a period word at the end (`pm`, or its first letter), the hour is on a 12-hour clock,
 * whatever the clock of the field. The case, dots and spaces of the word have no effect. The first
 * letter counts only when the two words start with different letters. Without a period word, the
 * hour is from 0 to 23. The function reads seconds only with the `seconds` option.
 */
export function readTime(text: string, { seconds = false, periods = ['AM', 'PM'] }: TimeFormat = {}): string | null {
    const plain = (word: string) => word.toLowerCase().replace(/[.\s]/g, '')
    const typed = text.trim()
    // The time ends at its last digit. What follows is a period word, in the script of any language.
    let cut = typed.length
    while (cut > 0 && !/\d/.test(typed[cut - 1])) cut -= 1
    const time = typed.slice(0, cut)
    let period: number | null = null
    if (cut < typed.length) {
        const said = plain(typed.slice(cut))
        const words = periods.map(plain)
        period = words.indexOf(said)
        if (period < 0 && words[0][0] !== words[1][0]) period = words.findIndex((word) => word[0] === said)
        if (period < 0) return null
    }
    let parts: string[]
    if (/^\d{1,6}$/.test(time))
        parts =
            time.length <= 2
                ? [time]
                : time.length <= 4
                  ? [time.slice(0, -2), time.slice(-2)]
                  : [time.slice(0, -4), time.slice(-4, -2), time.slice(-2)]
    else if (/^\d{1,2}([:.]\d{2}){1,2}$/.test(time)) parts = time.split(/[:.]/)
    else return null
    if (parts.length === 3 && !seconds) return null
    let hour = Number(parts[0])
    const [minute, second] = [Number(parts[1] ?? 0), Number(parts[2] ?? 0)]
    if (period !== null) {
        if (hour < 1 || hour > 12) return null
        hour = (hour % 12) + (period === 1 ? 12 : 0)
    }
    if (hour > 23 || minute > 59 || second > 59) return null
    return `${pad(hour)}:${pad(minute)}${seconds ? `:${pad(second)}` : ''}`
}

/** Writes a date and time for a reader: the date, a space, the time. */
export function formatDateTime(value: string, date: DateFormat = ISO_DATE, time: TimeFormat = {}): string {
    return `${formatDate(value.slice(0, 10), date)} ${formatTime(value.slice(11), time)}`
}

/**
 * Reads the typed date and time in `text` as `YYYY-MM-DDTHH:mm` (with `:ss` when the time has
 * seconds), or returns null when it is not one. The text is a date for `readDate`, then a space, a
 * comma or a `T`, then a time for `readTime`. Both are necessary.
 */
export function readDateTime(text: string, date: DateFormat = ISO_DATE, time: TimeFormat = {}): string | null {
    // The date ends at the first space, comma or `T`, as no date `readDate` reads holds one.
    const match = /^([^\sTt,]+)(?:\s*[Tt,]\s*|\s+)(\S.*)$/.exec(text.trim())
    if (match === null) return null
    const day = readDate(match[1], date)
    const clock = readTime(match[2], time)
    return day === null || clock === null ? null : `${day}T${clock}`
}

/** A date, a time or a date and time with its seconds written out, so two of a kind compare as text. */
const whole = (value: string) => (/(^|T)\d\d:\d\d$/.test(value) ? `${value}:00` : value)

/** Whether `value` is before `other`. Both are dates, times, or dates with times. */
export function isBefore(value: string, other: string): boolean {
    return whole(value) < whole(other)
}

/** Adds or removes the seconds of a time, or of a date and time: with `seconds`, `08:00` becomes `08:00:00`. */
export function fitSeconds<T extends string | undefined>(value: T, seconds: boolean): T {
    if (value === undefined) return value
    const short = /(^|T)\d\d:\d\d$/.test(value)
    return (seconds ? (short ? `${value}:00` : value) : short ? value : value.slice(0, -3)) as T
}

/** The day of a `Date` in the form of the library's fields, in the local time zone. */
export function isoDate(date: Date): string {
    return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** A `YYYY-MM-DD` day as a `Date` at its local midnight, for a calendar that uses `Date`. */
export function dateOf(value: string): Date {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day)
}

/** The times of a day every `step` minutes from midnight, as `HH:mm`. */
export function timesOfDay(step = 30): string[] {
    const times: string[] = []
    for (let minutes = 0; minutes < 24 * 60; minutes += Math.max(1, Math.round(step)))
        times.push(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`)
    return times
}

/** The options that name a date's fields, and those that name a time's; the rest (zone, calendar, digits) apply to both. */
const DATE_OPTIONS = ['dateStyle', 'weekday', 'era', 'year', 'month', 'day'] as const
const TIME_OPTIONS = [
    'timeStyle',
    'hour',
    'minute',
    'second',
    'fractionalSecondDigits',
    'dayPeriod',
    'hour12',
    'hourCycle',
    'timeZoneName',
] as const
const DATE_FIELDS = new Set<string>(['weekday', 'era', 'year', 'relatedYear', 'yearName', 'month', 'day'])
const TIME_FIELDS = new Set<string>(['hour', 'minute', 'second', 'fractionalSecond', 'dayPeriod', 'timeZoneName'])

/** Writes a date and a time as one text, with `format`. */
export interface DateTimeWriter {
    format(date: Date | number): string
}

/** How each locale joins a date and a time: the mark between them, and whether the date comes first. */
const joins = new Map<string, { joiner: string; dateFirst: boolean }>()

/** The mark the locale's short date and time are joined by (", " in English, a space in Japanese), read once per locale. */
function joinOf(locale: string): { joiner: string; dateFirst: boolean } {
    let join = joins.get(locale)
    if (join === undefined) {
        const parts = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' }).formatToParts(0)
        const field = (index: number) => parts.slice(index).find((part) => part.type !== 'literal')?.type ?? ''
        const at = parts.findIndex(
            (part, index) =>
                part.type === 'literal' &&
                index > 0 &&
                (DATE_FIELDS.has(parts[index - 1].type)
                    ? TIME_FIELDS.has(field(index))
                    : TIME_FIELDS.has(parts[index - 1].type) && DATE_FIELDS.has(field(index))),
        )
        join = at === -1 ? { joiner: ', ', dateFirst: true } : { joiner: parts[at].value, dateFirst: DATE_FIELDS.has(parts[at - 1].type) }
        joins.set(locale, join)
    }
    return join
}

/**
 * A writer for a date and a time in `locale` that joins them in the same way in every browser.
 * `Intl` joins them by its locale data, which differs between browsers. With the same English
 * options, Chromium gives "Nov 17, 11:00:00", and Safari on macOS gives "Nov 17 at 11:00:00".
 *
 * Here, `Intl` writes the date and the time separately, in the words and the order of the locale.
 * The mark between them is that of the locale's short date and time, which is the same in every
 * browser. It is ", " in English and Norwegian. With a long or full `dateStyle`, the locale's own
 * words join them ("at", "kl."), which are also the same in every browser. For options without a
 * time, or without a date, the result is that of `Intl`.
 */
export function dateTimeWriter(locale: string | readonly string[] | undefined, options: Intl.DateTimeFormatOptions): DateTimeWriter {
    const whole = new Intl.DateTimeFormat(locale as string | string[] | undefined, options)
    const picked = (keys: readonly (keyof Intl.DateTimeFormatOptions)[]) => keys.filter((key) => options[key] !== undefined)
    const dateKeys = picked(DATE_OPTIONS)
    const timeKeys = picked(TIME_OPTIONS)
    const fields = (keys: readonly string[]) => keys.some((key) => key !== 'hour12' && key !== 'hourCycle' && key !== 'timeZoneName')
    if (!fields(dateKeys) || !fields(timeKeys) || options.dateStyle === 'long' || options.dateStyle === 'full') return whole
    const only = (keep: readonly string[], drop: readonly string[]) =>
        Object.fromEntries(
            Object.entries(options).filter(([key]) => keep.includes(key) || !drop.includes(key)),
        ) as Intl.DateTimeFormatOptions
    const resolved = whole.resolvedOptions().locale
    const date = new Intl.DateTimeFormat(resolved, only(DATE_OPTIONS, TIME_OPTIONS))
    const time = new Intl.DateTimeFormat(resolved, only(TIME_OPTIONS, DATE_OPTIONS))
    const { joiner, dateFirst } = joinOf(resolved)
    return {
        format: (moment) =>
            dateFirst ? `${date.format(moment)}${joiner}${time.format(moment)}` : `${time.format(moment)}${joiner}${date.format(moment)}`,
    }
}

const englishFormats = new Map<string, DateTimeWriter>()

/**
 * Writes a date in American English with `Intl`, for the English default of a word. The options are
 * the same as those of the date skeleton in its catalog message. For example,
 * `{date, date, ::EEEEMMMMd}` is `weekday`, `month` long and `day`. Thus the word is the same with
 * and without a catalog.
 */
export function writeDay(date: Date, options: Intl.DateTimeFormatOptions): string {
    const key = JSON.stringify(options)
    let format = englishFormats.get(key)
    if (format === undefined) {
        format = dateTimeWriter('en-US', options)
        englishFormats.set(key, format)
    }
    return format.format(date)
}

/** The parts of a moment on the wall clock of `zone`, as numbers. */
function wallParts(ms: number, zone: string): number[] {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).formatToParts(ms)
    const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((one) => one.type === type)?.value ?? 0)
    return [part('year'), part('month'), part('day'), part('hour'), part('minute'), part('second')]
}

/** How far `zone`'s wall clock runs ahead of UTC at a moment, in milliseconds. */
function offsetAt(ms: number, zone: string): number {
    const [year, month, day, hour, minute, second] = wallParts(ms, zone)
    return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(ms / 1000) * 1000
}

/** A moment, `Date.parse`d from an ISO 8601 instant such as `2026-03-29T01:30:00Z`, or null. */
function instantMs(instant: string): number | null {
    const ms = Date.parse(instant)
    return Number.isNaN(ms) ? null : ms
}

/**
 * Changes an ISO 8601 instant into the wall-clock time of `zone`, in the form of the fields:
 * `YYYY-MM-DDTHH:mm`, with `:ss` when `seconds`. It returns null for text that is not an instant.
 * `zone` is an IANA time zone (`Europe/Oslo`) or `UTC`.
 */
export function wallClockOf(instant: string, zone: string, seconds = false): string | null {
    const ms = instantMs(instant)
    if (ms === null) return null
    const [year, month, day, hour, minute, second] = wallParts(ms, zone).map((part) => String(part).padStart(2, '0'))
    return `${year.padStart(4, '0')}-${month}-${day}T${hour}:${minute}${seconds ? `:${second}` : ''}`
}

/**
 * Changes a wall-clock time of `zone` into an ISO 8601 instant in UTC: `2026-03-29T01:30:00Z`. The
 * time is `YYYY-MM-DDTHH:mm`, with optional `:ss`, or only a day for its first moment.
 *
 * If the clock skips the time in spring, the result is later by the length of the gap. This is the
 * time on a clock that missed the change. For example, 02:30 on the day when Oslo goes from 02:00 to
 * 03:00 is 03:30. If the clock shows the time two times in autumn, the result is the first one,
 * before the change.
 */
export function instantOf(wall: string, zone: string): string | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(wall)
    if (match === null) return null
    const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part ?? 0))
    const local = Date.UTC(year, month - 1, day, hour, minute, second)
    const before = offsetAt(local - 86_400_000, zone)
    const after = offsetAt(local + 86_400_000, zone)
    const fits = (ms: number) => offsetAt(ms, zone) === local - ms
    const earlier = local - Math.max(before, after)
    const later = local - Math.min(before, after)
    // The first of the two the clock shows, else the one it shows, else past the gap at the offset before it.
    const ms = fits(earlier) ? earlier : fits(later) ? later : local - before
    return new Date(ms).toISOString().replace('.000Z', 'Z')
}
