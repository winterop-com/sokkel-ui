import { dateTimeWriter } from '../lib/dates'
import type { RelativeTimeOptions } from './RelativeTime'

const SECOND = 1000

const MINUTE = 60 * SECOND

const HOUR = 60 * MINUTE

const DAY = 24 * HOUR

/** The unit a distance is said in, the largest it holds once, and how many ms that unit is. */
const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * DAY],
    ['month', 30 * DAY],
    ['week', 7 * DAY],
    ['day', DAY],
    ['hour', HOUR],
    ['minute', MINUTE],
]

/** A date spelled with Intl options or by the app's own function. */
function spell(date: Date, format: Intl.DateTimeFormatOptions | ((date: Date) => string), locale?: string, timeZone?: string): string {
    return typeof format === 'function' ? format(date) : dateTimeWriter(locale, { timeZone, ...format }).format(date)
}

/**
 * `date` in words relative to `now`, such as "3 minutes ago" or "in 2 hours". The words use the
 * largest whole unit in the distance, and "now" within a minute. After a `horizon`, the text is the
 * date itself.
 */
export function relativeTime(
    date: Date,
    now: Date,
    {
        locale,
        length = 'long',
        numeric = 'auto',
        rounding = 'trunc',
        nowWithin = MINUTE,
        now: nowWord,
        horizon,
        horizonDate = { dateStyle: 'medium' },
        timeZone,
    }: RelativeTimeOptions = {},
): string {
    const format = new Intl.RelativeTimeFormat(locale, { numeric, style: length })
    const distance = date.getTime() - now.getTime()
    if (Math.abs(distance) < nowWithin) return nowWord ?? format.format(0, 'second')
    if (horizon !== undefined && Math.abs(distance) >= horizon) return spell(date, horizonDate, locale, timeZone)
    // A half rounds away from now either way, so 90 minutes ago and ahead are both 2 hours.
    const cut = rounding === 'round' ? (value: number) => Math.sign(value) * Math.round(Math.abs(value)) : Math.trunc
    for (const [unit, size] of UNITS) {
        const count = cut(distance / size)
        if (count !== 0) return format.format(count, unit)
    }
    return format.format(cut(distance / SECOND), 'second')
}

/** The exact time that a relative time shows on hover, from Intl options or the app's own function. */
export function exactTime(
    date: Date,
    {
        locale,
        timeZone,
        exact = { dateStyle: 'full', timeStyle: 'medium' },
    }: { locale?: string; timeZone?: string; exact?: Intl.DateTimeFormatOptions | ((date: Date) => string) } = {},
): string {
    return spell(date, exact, locale, timeZone)
}

/** The time until the words for a date at this distance can change, so that a clock knows when to update them. */
export function tickFor(distance: number): number {
    const far = Math.abs(distance)
    if (far < HOUR) return 15 * SECOND
    if (far < DAY) return MINUTE
    return HOUR
}
