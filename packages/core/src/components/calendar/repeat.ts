import { addDays, addMonths, addWeeks, startOfDay } from 'date-fns'

import { writeDay } from '../../lib/dates'
import { writeCount } from '../../lib/numbers'

/** How often an event repeats. */
export type RepeatFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

/**
 * How an event repeats: every `interval` days, weeks, months or years from its first time. A weekly
 * event is on `weekdays`. A monthly event is on the date of its first day, and a yearly event is on
 * its first day. The event ends on its last day (`until`), after a number of times (`count`), or
 * never.
 */
export interface RepeatRule {
    frequency: RepeatFrequency
    /** The number of days, weeks, months or years between two times. The default is 1. */
    interval?: number
    /** The weekdays of a weekly event, with 0 for Sunday. The default is the weekday of its first day. */
    weekdays?: readonly number[]
    /** The last possible day of the event, as `YYYY-MM-DD`. */
    until?: string
    /** The total number of times that the event happens, with the first one included. */
    count?: number
}

/** Monday to Friday, as the weekdays of a weekly rule. */
export const WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5]

/** The most times `repeatDates` walks a rule, so a rule that never ends stops. */
const STEPS = 20_000

/** The interval of the rule as a whole number, with a minimum of 1. */
export const intervalOf = (rule: RepeatRule): number => Math.max(1, Math.floor(rule.interval ?? 1))

/**
 * The weekdays of a weekly rule, in the order of a week that starts on `weekStartsOn`. Without
 * weekdays in the rule, this is the weekday of its first day.
 */
export function weekdaysOf(rule: RepeatRule, first: Date, weekStartsOn: 0 | 1 = 1): number[] {
    const days = rule.weekdays === undefined || rule.weekdays.length === 0 ? [first.getDay()] : [...new Set(rule.weekdays)]
    return days.sort((a, b) => ((a - weekStartsOn + 7) % 7) - ((b - weekStartsOn + 7) % 7))
}

/** The day after `until`, at midnight: the first a rule no longer falls on. */
function pastUntil(until: string | undefined): Date | undefined {
    const match = until === undefined ? null : /^(\d{4})-(\d{2})-(\d{2})$/.exec(until)
    return match === null ? undefined : new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1)
}

/**
 * The times of a rule from `first` (the first start of the event), in order. They start on or after
 * `from` and before `to`, each at the time of day of the first one. A monthly or yearly rule skips a
 * month or a year that does not have its date (the 31st, the 29th of February). Times before `from`
 * still count toward `count`.
 */
export function repeatDates(rule: RepeatRule | null, first: Date, from: Date, to: Date, weekStartsOn: 0 | 1 = 1): Date[] {
    if (rule === null) return first >= from && first < to ? [first] : []
    const every = intervalOf(rule)
    const end = pastUntil(rule.until)
    const found: Date[] = []
    let made = 0
    /** Takes a candidate in order; false once the walk is past its end. */
    const take = (date: Date): boolean => {
        if (date >= to || (end !== undefined && date >= end) || (rule.count !== undefined && made >= rule.count)) return false
        made += 1
        if (date >= from) found.push(date)
        return true
    }
    if (rule.frequency === 'weekly') {
        const days = weekdaysOf(rule, first, weekStartsOn)
        const weekStart = addDays(first, -((first.getDay() - weekStartsOn + 7) % 7))
        for (let week = 0; week < STEPS; week += every) {
            for (const day of days) {
                const date = addDays(addWeeks(weekStart, week), (day - weekStartsOn + 7) % 7)
                if (date < first) continue
                if (!take(date)) return found
            }
        }
        return found
    }
    for (let step = 0; step < STEPS; step += 1) {
        let date: Date
        if (rule.frequency === 'daily') date = addDays(first, step * every)
        else {
            date = addMonths(first, step * every * (rule.frequency === 'yearly' ? 12 : 1))
            // addMonths keeps to the month's last day; a month without the date is skipped.
            if (date.getDate() !== first.getDate()) {
                if (date >= to) return found
                continue
            }
        }
        if (!take(date)) return found
    }
    return found
}

/** Whether a weekly rule is for Monday to Friday, every week. */
export function isWeekdays(rule: RepeatRule, first: Date): boolean {
    const days = weekdaysOf(rule, first)
    return rule.frequency === 'weekly' && intervalOf(rule) === 1 && days.length === 5 && WEEKDAYS.every((day) => days.includes(day))
}

const ORDINAL: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' }
const ordinals = new Intl.PluralRules('en-US', { type: 'ordinal' })

/** A day of the month in English: 1st, 2nd, 23rd. */
export const ordinal = (day: number): string => `${day.toLocaleString('en-US')}${ORDINAL[ordinals.select(day)] ?? 'th'}`

/** English names joined: `Monday`, `Monday and Thursday`, `Monday, Wednesday, and Friday`. */
const joined = (names: readonly string[]) => new Intl.ListFormat('en-US', { type: 'conjunction' }).format(names)

/**
 * A rule in English without its end: `Every week on Monday and Thursday`,
 * `Every 2 months on the 5th`. `sayRepeat` (from `RepeatField`) writes it in the words of a repeat
 * field and in the locale.
 */
export function repeatLine(rule: RepeatRule, first: Date, weekStartsOn: 0 | 1 = 1): string {
    const every = intervalOf(rule)
    const unit = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' }[rule.frequency]
    const head = every === 1 ? `Every ${unit}` : `Every ${writeCount(every)} ${unit}s`
    if (isWeekdays(rule, first)) return 'Every weekday'
    if (rule.frequency === 'weekly') {
        const names = weekdaysOf(rule, first, weekStartsOn).map((day) =>
            writeDay(addDays(startOfDay(first), day - first.getDay()), { weekday: 'long' }),
        )
        return `${head} on ${joined(names)}`
    }
    if (rule.frequency === 'monthly') return `${head} on the ${ordinal(first.getDate())}`
    if (rule.frequency === 'yearly') return `${head} on ${writeDay(first, { month: 'long', day: 'numeric' })}`
    return head
}

/** The last day of a rule, at midnight, when the rule ends on a day. */
export function lastDayOf(rule: RepeatRule): Date | undefined {
    const end = pastUntil(rule.until)
    return end === undefined ? undefined : addDays(end, -1)
}

/**
 * A rule in English, as a line under the event:
 * `Every week on Monday and Thursday, until January 14, 2027`, `Every 2 months on the 5th, 10 times`.
 * `sayRepeat` (from `RepeatField`) writes it in the words of a repeat field and in the locale.
 */
export function describeRepeat(rule: RepeatRule, first: Date, weekStartsOn: 0 | 1 = 1): string {
    const line = repeatLine(rule, first, weekStartsOn)
    const last = lastDayOf(rule)
    if (last !== undefined) return `${line}, until ${writeDay(last, { month: 'long', day: 'numeric', year: 'numeric' })}`
    if (rule.count !== undefined) return `${line}, ${rule.count === 1 ? 'once' : `${writeCount(rule.count)} times`}`
    return line
}
