import type { WordsPart, WordMessages } from '../lib/words'
import { STATUS_CSS } from '../lib/status'
import type { UptimeBarWords, UptimeDay } from './UptimeBar'

export const UPTIME_BAR_WORDS: UptimeBarWords = {
    uptime: (percent) => `${percent} uptime`,
    since: (days) => `${days.toLocaleString('en-US')} days ago`,
    today: 'Today',
    noData: 'No data',
}

/** Where a catalog holds an uptime bar's words, and the arguments its phrases name. */
export const UPTIME_BAR_PART: WordsPart<UptimeBarWords> = {
    id: 'uptimeBar',
    words: UPTIME_BAR_WORDS,
    args: { uptime: 'percent', since: 'days' },
}

/** An uptime bar's phrases as ICU messages in English, for the catalog. */
export const UPTIME_BAR_MESSAGES: WordMessages<UptimeBarWords> = { uptime: '{percent} uptime', since: '{days, number} days ago' }

/** The gap between two days, in pixels: `gap-px` below. */
const GAP = 1

const DAYS = new Map<string, Intl.DateTimeFormat>()

/** A `YYYY-MM-DD` day in the format of a locale: `Nov 3, 2026` in `en-US`. */
export function formatUptimeDay(date: string, locale = 'en-US'): string {
    const when = new Date(`${date}T00:00:00Z`)
    if (Number.isNaN(when.getTime())) return date
    let day = DAYS.get(locale)
    if (day === undefined) {
        day = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
        DAYS.set(locale, day)
    }
    return day.format(when)
}

/** An uptime with two decimals: `0.99951` is `99.95%`. */
export function formatUptime(uptime: number): string {
    return `${(Math.floor(uptime * 10_000) / 100).toFixed(2)}%`
}

/** The color of a day from its uptime alone: full uptime is good, a small loss is a warning, and more is critical. */
export function uptimeColor(uptime: number | null): string {
    if (uptime === null) return 'color-mix(in oklab, var(--muted-foreground) 22%, var(--card))'
    if (uptime >= 0.999) return STATUS_CSS.good
    if (uptime >= 0.99) return STATUS_CSS.warning
    return STATUS_CSS.critical
}

/** The part of the time that was up, for all the measured days, or null when there are none. */
export function overallUptime(days: readonly UptimeDay[]): number | null {
    const measured = days.filter((day) => day.uptime !== null)
    if (measured.length === 0) return null
    return measured.reduce((sum, day) => sum + (day.uptime ?? 0), 0) / measured.length
}

/** The number of days with the width `minBarWidth` that fit a space of `width` pixels, and at least one. */
export function daysThatFit(width: number, minBarWidth: number): number {
    return Math.max(1, Math.floor((width + GAP) / (minBarWidth + GAP)))
}
