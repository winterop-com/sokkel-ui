import type { WordMessages, WordsPart } from './words'
import { writeCount } from './numbers'
/** A day of the month from a rule: the last day (`L`), the last weekday (`LW`), or the weekday nearest to a day (`15W`). */
export type CronDayRule = { kind: 'last' } | { kind: 'lastWeekday' } | { kind: 'nearestWeekday'; day: number }

/** A day of the week by its place in the month: the second Friday (`5#2`) or the last Friday (`5L`). */
export type CronWeekdayRule = { kind: 'nth'; weekday: number; nth: number } | { kind: 'last'; weekday: number }

/** A cron expression with five fields. Each field has the values that it allows. */
export interface Cron {
    minutes: readonly number[]
    hours: readonly number[]
    days: readonly number[]
    months: readonly number[]
    weekdays: readonly number[]
    /** The days of the month from a rule, in addition to the numbered `days`. */
    dayRules?: readonly CronDayRule[]
    /** The days of the week by their place in the month, in addition to the plain `weekdays`. */
    weekdayRules?: readonly CronWeekdayRule[]
    /** Whether the day of the month is `*` (or `?`). `anyWeekday` is the same for the weekday. */
    anyDay: boolean
    anyWeekday: boolean
    /**
     * Whether a day must match both the days of the month and the weekdays. This is true when both fields have a value
     * and one of them starts with `*`. That is a step over the full field, as in Vixie cron. If not, a day that matches
     * one of the two is sufficient.
     */
    bothDays?: boolean
    /**
     * Whether the minute or the hour field starts with `*`. Such an expression runs in both passes of the hour that the
     * clock repeats in autumn, as in Vixie cron. An expression with fixed times runs only in the first pass.
     */
    wildcardTime?: boolean
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const FIELDS = [
    { min: 0, max: 59, names: [] as string[], offset: 0 },
    { min: 0, max: 23, names: [] as string[], offset: 0 },
    { min: 1, max: 31, names: [] as string[], offset: 0 },
    { min: 1, max: 12, names: MONTHS, offset: 1 },
    { min: 0, max: 7, names: WEEKDAYS, offset: 0 },
] as const

function value(text: string, field: (typeof FIELDS)[number]): number | null {
    const named = field.names.indexOf(text.toLowerCase())
    if (named >= 0) return named + field.offset
    if (!/^\d+$/.test(text)) return null
    const number = Number(text)
    return number >= field.min && number <= field.max ? number : null
}

function field(text: string, at: (typeof FIELDS)[number]): number[] | null {
    const out = new Set<number>()
    for (const part of text.split(',')) {
        const [range, stepText, extra] = part.split('/')
        if (extra !== undefined || range === '') return null
        const step = stepText === undefined ? 1 : /^\d+$/.test(stepText) ? Number(stepText) : 0
        // A step past the field's largest value steps nowhere, so it is refused, as cronie does.
        if (step < 1 || step > at.max) return null
        let from: number
        let to: number
        if (range === '*') {
            from = at.min
            to = at.max
        } else {
            const [low, high, more] = range.split('-')
            if (more !== undefined) return null
            const start = value(low, at)
            const end = high === undefined ? (stepText === undefined ? start : at.max) : value(high, at)
            if (start === null || end === null || end < start) return null
            from = start
            to = end
        }
        for (let v = from; v <= to; v += step) out.add(v)
    }
    return [...out].sort((a, b) => a - b)
}

/** A day-of-the-month part read as a rule; undefined when it is a plain one, null when it is a rule out of range. */
function dayRule(part: string): CronDayRule | null | undefined {
    const text = part.toUpperCase()
    if (text === 'L') return { kind: 'last' }
    if (text === 'LW') return { kind: 'lastWeekday' }
    const near = /^(\d+)W$/.exec(text)
    if (near === null) return undefined
    const day = Number(near[1])
    return day >= 1 && day <= 31 ? { kind: 'nearestWeekday', day } : null
}

/** A day-of-the-week part read as a rule (`5#2`, `friL`); undefined when it is a plain one, null when out of range. */
function weekdayRule(part: string): CronWeekdayRule | null | undefined {
    const ruled = /^([a-z]+|\d)(?:#(\d)|L)$/i.exec(part)
    if (ruled === null) return undefined
    const weekday = value(ruled[1], FIELDS[4])
    if (weekday === null) return null
    if (ruled[2] === undefined) return { kind: 'last', weekday: weekday % 7 }
    const nth = Number(ruled[2])
    return nth >= 1 && nth <= 5 ? { kind: 'nth', weekday: weekday % 7, nth } : null
}

/** Splits the rules out of a field's parts, leaving the plain parts joined; null when a rule is out of range. */
function rules<T>(text: string, read: (part: string) => T | null | undefined): { plain: string; rules: T[] } | null {
    const plain: string[] = []
    const found: T[] = []
    for (const part of text.split(',')) {
        const rule = read(part)
        if (rule === null) return null
        if (rule === undefined) plain.push(part)
        else found.push(rule)
    }
    return { plain: plain.join(','), rules: found }
}

/**
 * Reads a cron expression with five fields, or returns null when it is not one. It allows names such as `mon` and
 * `jan`. The day fields allow `?` for any day. The day of the month allows `L`, `LW` and `15W`, and the day of the week
 * allows `5#2` and `5L`.
 */
export function parseCron(expression: string): Cron | null {
    const parts = expression
        .trim()
        .split(/\s+/)
        .map((part, index) => ((index === 2 || index === 4) && part === '?' ? '*' : part))
    if (parts.length !== 5) return null
    const days = rules(parts[2], dayRule)
    const weekdays = rules(parts[4], weekdayRule)
    if (days === null || weekdays === null) return null
    const texts = [parts[0], parts[1], days.plain, parts[3], weekdays.plain]
    // A day field of rules alone has no plain values.
    const read = texts.map((part, index) => (part === '' && (index === 2 || index === 4) ? [] : field(part, FIELDS[index])))
    if (read.some((one) => one === null)) return null
    const [minutes, hours, dayValues, months, weekdayValues] = read as number[][]
    return {
        minutes,
        hours,
        days: dayValues,
        months,
        weekdays: [...new Set(weekdayValues.map((day) => day % 7))].sort((a, b) => a - b),
        dayRules: days.rules,
        weekdayRules: weekdays.rules,
        anyDay: parts[2] === '*',
        anyWeekday: parts[4] === '*',
        bothDays: parts[2] !== '*' && parts[4] !== '*' && (parts[2].startsWith('*') || parts[4].startsWith('*')),
        wildcardTime: parts[0].startsWith('*') || parts[1].startsWith('*'),
    }
}

/** Whether a day of the month, `date` of `length` days falling on `weekday`, is one a rule names. */
function dayRuleMatches(rule: CronDayRule, date: number, weekday: number, length: number): boolean {
    const weekdayOf = (day: number) => (((weekday + day - date) % 7) + 7) % 7
    if (rule.kind === 'last') return date === length
    if (rule.kind === 'lastWeekday') {
        const last = weekdayOf(length)
        return date === length - (last === 6 ? 1 : last === 0 ? 2 : 0)
    }
    if (rule.day > length) return false
    // The weekday nearest the day, never leaving the month: Saturday the 1st runs Monday the 3rd.
    const on = weekdayOf(rule.day)
    const target =
        on === 6 ? (rule.day === 1 ? 3 : rule.day - 1) : on === 0 ? (rule.day === length ? rule.day - 2 : rule.day + 1) : rule.day
    return date === target
}

function dayMatches(cron: Cron, date: Date): boolean {
    if (!cron.months.includes(date.getUTCMonth() + 1)) return false
    const at = date.getUTCDate()
    const on = date.getUTCDay()
    const length = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
    const day = cron.days.includes(at) || (cron.dayRules ?? []).some((rule) => dayRuleMatches(rule, at, on, length))
    const weekday =
        cron.weekdays.includes(on) ||
        (cron.weekdayRules ?? []).some(
            (rule) => rule.weekday === on && (rule.kind === 'last' ? at + 7 > length : Math.ceil(at / 7) === rule.nth),
        )
    if (cron.anyDay && cron.anyWeekday) return true
    if (cron.anyDay) return weekday
    if (cron.anyWeekday) return day
    return cron.bothDays === true ? day && weekday : day || weekday
}

/** A wall-clock time in a time zone. The month counts from 1, and the weekday counts from Sunday as 0. */
export interface ZonedTime {
    year: number
    month: number
    day: number
    hour: number
    minute: number
    weekday: number
}

const MINUTE = 60_000
const DAY = 86_400_000
const formats = new Map<string, Intl.DateTimeFormat>()

function formatFor(timeZone: string): Intl.DateTimeFormat {
    let format = formats.get(timeZone)
    if (format === undefined) {
        format = new Intl.DateTimeFormat('en-US', {
            timeZone,
            hourCycle: 'h23',
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
        })
        formats.set(timeZone, format)
    }
    return format
}

/** The wall-clock time of an instant in an IANA time zone. The default is UTC. */
export function zonedTime(date: Date, timeZone?: string): ZonedTime {
    if (timeZone === undefined || timeZone === 'UTC') {
        return {
            year: date.getUTCFullYear(),
            month: date.getUTCMonth() + 1,
            day: date.getUTCDate(),
            hour: date.getUTCHours(),
            minute: date.getUTCMinutes(),
            weekday: date.getUTCDay(),
        }
    }
    const parts: Record<string, number> = {}
    for (const part of formatFor(timeZone).formatToParts(date)) if (part.type !== 'literal') parts[part.type] = Number(part.value)
    const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
    return { year: parts.year, month: parts.month, day: parts.day, hour: parts.hour, minute: parts.minute, weekday }
}

/**
 * The offset of the wall clock of a time zone from UTC at an instant, in milliseconds and accurate to the minute. It is
 * positive when the zone is ahead of UTC.
 */
export function zoneOffset(date: Date, timeZone?: string): number {
    if (timeZone === undefined || timeZone === 'UTC') return 0
    const at = zonedTime(date, timeZone)
    return Date.UTC(at.year, at.month - 1, at.day, at.hour, at.minute) - Math.floor(date.getTime() / MINUTE) * MINUTE
}

/**
 * The instants a wall-clock time, written as a UTC timestamp, names in a zone whose offset is
 * `before` on the day before and `after` on the day after. A time the clock skips is moved to the
 * instant the clock jumps; a time the clock passes twice gives both passes with `both`, else its
 * first pass.
 */
function instantsOf(wall: number, before: number, after: number, timeZone: string, both: boolean): number[] {
    if (before === after) return [wall - before]
    const passes = [...new Set([wall - before, wall - after])]
        .filter((at) => at + zoneOffset(new Date(at), timeZone) === wall)
        .sort((a, b) => a - b)
    if (passes.length > 0) return both ? passes : passes.slice(0, 1)
    let low = Math.min(wall - before, wall - after)
    let high = Math.max(wall - before, wall - after)
    while (high - low > MINUTE) {
        const middle = low + Math.floor((high - low) / 2 / MINUTE) * MINUTE
        if (zoneOffset(new Date(middle), timeZone) === after) high = middle
        else low = middle
    }
    return [high]
}

/** Whether this runtime knows the time zone `timeZone`. */
export function knownZone(timeZone: string): boolean {
    try {
        if (timeZone !== 'UTC') formatFor(timeZone)
        return true
    } catch {
        return false
    }
}

/**
 * The next run times of the expression after `from`. There are fewer than `count` when no more come in the next eight
 * years. The expression is in wall-clock time of `timeZone`, an IANA name such as Europe/Oslo, or in UTC without it. A
 * time zone that the runtime does not know gives no runs.
 *
 * When the clock changes, the rules are those of Vixie cron and cronie:
 *
 * - A time that the clock skips in spring runs one time, at the instant of the change (02:30 runs at 03:00).
 * - A time that the clock repeats in autumn runs one time, in its first pass.
 * - An expression whose minute or hour field starts with `*`, such as `0 * * * *`, runs in both passes. It follows real
 *   time.
 */
export function nextRuns(expression: string | Cron, from: Date, count = 5, timeZone?: string): Date[] {
    const cron = typeof expression === 'string' ? parseCron(expression) : expression
    if (cron === null) return []
    const zone = timeZone === 'UTC' ? undefined : timeZone
    if (zone !== undefined && !knownZone(zone)) return []
    const runs: Date[] = []
    const local = zonedTime(from, zone)
    const start = Date.UTC(local.year, local.month - 1, local.day)
    for (let offset = 0; offset < 366 * 8 && runs.length < count; offset++) {
        const day = start + offset * DAY
        if (!dayMatches(cron, new Date(day))) continue
        const before = zoneOffset(new Date(day - DAY / 2), zone)
        const after = zoneOffset(new Date(day + DAY * 1.5), zone)
        const instants: number[] = []
        for (const hour of cron.hours) {
            for (const minute of cron.minutes) {
                const wall = day + hour * 3_600_000 + minute * MINUTE
                if (zone === undefined) instants.push(wall)
                else instants.push(...instantsOf(wall, before, after, zone, cron.wildcardTime === true))
            }
        }
        for (const at of instants.sort((a, b) => a - b)) {
            const last = runs.at(-1)
            if (at > from.getTime() && (last === undefined || at > last.getTime())) runs.push(new Date(at))
            if (runs.length === count) return runs
        }
    }
    return runs
}

const pad = (number: number) => String(number).padStart(2, '0')

function ordinal(number: number): string {
    const tens = number % 100
    if (tens >= 11 && tens <= 13) return `${number.toLocaleString('en-US')}th`
    return `${number.toLocaleString('en-US')}${['th', 'st', 'nd', 'rd'][number % 10] ?? 'th'}`
}

/**
 * The words in which `describeCron` describes an expression, one phrase at a time. A time arrives as `02:00`, and the
 * days of the week and the months arrive by their names in `dayNames` and `monthNames`. A list arrives as one text,
 * joined with `separator` and `lastSeparator`. Thus every word is a string that the catalog of an app can hold.
 */
export interface CronWords {
    /** The days of the week, with Sunday first. */
    dayNames: readonly string[]
    monthNames: readonly string[]
    /** The text between the items of a list, except the last two: the ", " of "Monday, Tuesday and Friday". */
    separator: string
    /** The text between the last two items of a list: the " and " of "Monday, Tuesday and Friday". */
    lastSeparator: string
    /** A day of the month as an ordinal: "1st". */
    ordinal: (day: number) => string
    everyMinute: string
    everyMinutes: (step: number) => string
    /** One time each hour, at a minute after the hour, where 0 is on the hour. */
    everyHour: (minute: number) => string
    /** Every few hours from midnight, at a minute after each. */
    everyHours: (step: number, minute: number) => string
    /** One time each hour between two times. */
    hourly: (from: string, to: string) => string
    /** At a few times of the day, joined: "02:00 and 14:00". */
    at: (times: string) => string
    /** Every few minutes between two times. */
    minutesBetween: (step: number, from: string, to: string) => string
    /** Every minute between two times: "every minute from 09:00 to 17:59". */
    everyMinuteBetween: (from: string, to: string) => string
    /** Every minute of a few hours that do not follow each other, joined: "every minute of hours 2 and 14". */
    everyMinuteOfHours: (hours: string) => string
    /** Any other set of minutes and hours, each one joined. */
    minutesOfHours: (minutes: string, hours: string) => string
    /** Times of the day, on every day: "every day at 02:00". */
    daily: (time: string) => string
    /** Days of the month as ordinals, joined: "1st and 15th". */
    onDays: (days: string) => string
    weekdays: string
    weekends: string
    /** `L`: "on the last day of the month". */
    lastDay: string
    /** `LW`: "on the last weekday of the month". */
    lastWeekday: string
    /** `15W`, with the day as an ordinal: "on the weekday nearest the 15th". */
    nearestWeekday: (day: string) => string
    /** `5#2`, with the place as an ordinal and the name of the day: "on the 2nd Friday of the month". */
    nthOf: (nth: string, day: string) => string
    /** `5L`, with the name of the day: "on the last Friday of the month". */
    lastOf: (day: string) => string
    /** A range of days of the week: "on Monday to Thursday". */
    weekdayRange: (from: string, to: string) => string
    /** Days of the week by name, joined. */
    onWeekdays: (days: string) => string
    /** Every few days of the month from the 1st, with the step as an ordinal: "on every 2nd day of the month". */
    everyNthDay: (nth: string) => string
    /** Days of the month or days of the week, when the expression names both. */
    either: (days: string, weekdays: string) => string
    /** Days of the month that are also days of the week, when one of the two fields starts with `*`. */
    both: (days: string, weekdays: string) => string
    /** Months by name, joined. */
    inMonths: (months: string) => string
    /** Joins the parts that apply into one sentence. */
    sentence: (parts: readonly string[]) => string
}

/** The English words that `describeCron` uses by default. */
export const CRON_WORDS: CronWords = {
    dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    separator: ', ',
    lastSeparator: ' and ',
    ordinal,
    everyMinute: 'every minute',
    everyMinutes: (step) => `every ${String(step)} minutes`,
    everyHour: (minute) => (minute === 0 ? 'every hour, on the hour' : `every hour at ${writeCount(minute)} minutes past`),
    everyHours: (step, minute) => `every ${String(step)} hours${minute === 0 ? '' : ` at ${writeCount(minute)} minutes past`}`,
    hourly: (from, to) => `every hour from ${from} to ${to}`,
    at: (times) => `at ${times}`,
    minutesBetween: (step, from, to) => `every ${String(step)} minutes from ${from} to ${to}`,
    everyMinuteBetween: (from, to) => `every minute from ${from} to ${to}`,
    everyMinuteOfHours: (hours) => `every minute of hours ${hours}`,
    minutesOfHours: (minutes, hours) => `at minute ${writeCount(minutes)} of hour ${hours}`,
    daily: (time) => `every day ${time}`,
    onDays: (days) => `on the ${days}`,
    weekdays: 'on weekdays',
    weekends: 'on weekends',
    lastDay: 'on the last day of the month',
    lastWeekday: 'on the last weekday of the month',
    nearestWeekday: (day) => `on the weekday nearest the ${day}`,
    nthOf: (nth, day) => `on the ${nth} ${day} of the month`,
    lastOf: (day) => `on the last ${day} of the month`,
    weekdayRange: (from, to) => `on ${from} to ${to}`,
    onWeekdays: (days) => `on ${days}`,
    everyNthDay: (nth) => `on every ${nth} day of the month`,
    either: (days, weekdays) => `${days} or ${weekdays}`,
    both: (days, weekdays) => `${days}, when it falls ${weekdays}`,
    inMonths: (months) => `in ${months}`,
    sentence: (parts) => {
        const full = parts.join(' ')
        return full.charAt(0).toUpperCase() + full.slice(1)
    },
}

/** Where a catalog holds the words that describe a cron schedule, and the arguments its phrases name. */
export const CRON_PART: WordsPart<CronWords> = {
    id: 'cron',
    words: CRON_WORDS,
    args: {
        ordinal: 'number',
        everyMinutes: 'step',
        everyHour: 'minute',
        everyHours: 'step minute',
        hourly: 'from to',
        at: 'times',
        minutesBetween: 'step from to',
        everyMinuteBetween: 'from to',
        everyMinuteOfHours: 'hours',
        minutesOfHours: 'minutes hours',
        daily: 'time',
        onDays: 'days',
        nearestWeekday: 'day',
        nthOf: 'nth day',
        lastOf: 'day',
        weekdayRange: 'from to',
        onWeekdays: 'days',
        everyNthDay: 'nth',
        either: 'days weekdays',
        both: 'days weekdays',
        inMonths: 'months',
    },
}

/** The phrases that describe a cron schedule as ICU messages in English, for the catalog. */
export const CRON_MESSAGES: WordMessages<CronWords> = {
    ordinal: '{number, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}',
    everyMinutes: 'every {step} minutes',
    everyHour: '{minute, plural, =0 {every hour, on the hour} other {every hour at {minute} minutes past}}',
    everyHours: 'every {step} hours{minute, plural, =0 {} other { at {minute} minutes past}}',
    hourly: 'every hour from {from} to {to}',
    at: 'at {times}',
    minutesBetween: 'every {step} minutes from {from} to {to}',
    everyMinuteBetween: 'every minute from {from} to {to}',
    everyMinuteOfHours: 'every minute of hours {hours}',
    minutesOfHours: 'at minute {minutes} of hour {hours}',
    daily: 'every day {time}',
    onDays: 'on the {days}',
    nearestWeekday: 'on the weekday nearest the {day}',
    nthOf: 'on the {nth} {day} of the month',
    lastOf: 'on the last {day} of the month',
    weekdayRange: 'on {from} to {to}',
    onWeekdays: 'on {days}',
    everyNthDay: 'on every {nth} day of the month',
    either: '{days} or {weekdays}',
    both: '{days}, when it falls {weekdays}',
    inMonths: 'in {months}',
    sentence: null,
}

/** A run of whole numbers with an even step from the field's start, as `*` or `a-b/n` writes it. */
function stepOf(values: readonly number[], min: number, max: number): number | null {
    if (values.length < 2 || values[0] !== min) return null
    const step = values[1] - values[0]
    if (values.some((v, index) => v !== min + index * step)) return null
    return max - values[values.length - 1] < step ? step : null
}

function contiguous(values: readonly number[]): boolean {
    return values.length > 2 && runsOn(values)
}

/** Whether the values run on without a gap, one alone included. */
function runsOn(values: readonly number[]): boolean {
    return values.length > 0 && values.every((v, index) => index === 0 || v === values[index - 1] + 1)
}

/** A list joined in the words' separators. */
function joined(items: readonly string[], words: CronWords): string {
    if (items.length <= 1) return items.join('')
    return items.slice(0, -1).join(words.separator) + words.lastSeparator + items[items.length - 1]
}

function weekdays(days: readonly number[], words: CronWords): string {
    if (days.length === 5 && days.join() === '1,2,3,4,5') return words.weekdays
    if (days.length === 2 && days.join() === '0,6') return words.weekends
    const order = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    if (contiguous(order.map((d) => (d + 6) % 7)))
        return words.weekdayRange(words.dayNames[order[0]], words.dayNames[order[order.length - 1]])
    return words.onWeekdays(
        joined(
            order.map((d) => words.dayNames[d]),
            words,
        ),
    )
}

/**
 * Describes the expression in words, in English by default: "At 02:00 on weekdays", "At 09:00 on the 2nd Friday of the
 * month". It returns null when the text is not a cron expression with five fields. `words` gives another language, one
 * phrase at a time.
 */
export function describeCron(expression: string, words?: Partial<CronWords>): string | null {
    const cron = parseCron(expression)
    if (cron === null) return null
    const said: CronWords = { ...CRON_WORDS, ...words }
    const everyMinute = cron.minutes.length === 60
    const everyHour = cron.hours.length === 24
    const minuteStep = stepOf(cron.minutes, 0, 59)
    const hourStep = stepOf(cron.hours, 0, 23)
    const clock = (hour: number, minute: number) => `${pad(hour)}:${pad(minute)}`
    const first = cron.hours[0]
    const last = cron.hours[cron.hours.length - 1]
    const times = cron.hours.length * cron.minutes.length

    let time: string
    let recurs = true
    if (everyMinute && everyHour) time = said.everyMinute
    else if (everyMinute && runsOn(cron.hours)) time = said.everyMinuteBetween(clock(first, 0), clock(last, 59))
    else if (everyMinute) time = said.everyMinuteOfHours(joined(cron.hours.map(String), said))
    else if (minuteStep !== null && everyHour) time = said.everyMinutes(minuteStep)
    else if (cron.minutes.length === 1 && everyHour) time = said.everyHour(cron.minutes[0])
    else if (cron.minutes.length === 1 && hourStep !== null) time = said.everyHours(hourStep, cron.minutes[0])
    else if (cron.minutes.length === 1 && contiguous(cron.hours))
        time = said.hourly(clock(first, cron.minutes[0]), clock(last, cron.minutes[0]))
    else if (times > 4 && minuteStep !== null && runsOn(cron.hours))
        time = said.minutesBetween(minuteStep, clock(first, 0), clock(last, 59))
    else {
        recurs = false
        time =
            times <= 4
                ? said.at(
                      joined(
                          cron.hours.flatMap((hour) => cron.minutes.map((minute) => clock(hour, minute))),
                          said,
                      ),
                  )
                : said.minutesOfHours(joined(cron.minutes.map(String), said), joined(cron.hours.map(String), said))
    }

    const dayStep = stepOf(cron.days, 1, 31)
    const dayParts = [
        ...(cron.days.length === 0
            ? []
            : [
                  dayStep !== null && dayStep > 1
                      ? said.everyNthDay(said.ordinal(dayStep))
                      : said.onDays(joined(cron.days.map(said.ordinal), said)),
              ]),
        ...(cron.dayRules ?? []).map((rule) =>
            rule.kind === 'last'
                ? said.lastDay
                : rule.kind === 'lastWeekday'
                  ? said.lastWeekday
                  : said.nearestWeekday(said.ordinal(rule.day)),
        ),
    ]
    const weekParts = [
        ...(cron.weekdays.length > 0 ? [weekdays(cron.weekdays, said)] : []),
        ...(cron.weekdayRules ?? []).map((rule) =>
            rule.kind === 'last'
                ? said.lastOf(said.dayNames[rule.weekday])
                : said.nthOf(said.ordinal(rule.nth), said.dayNames[rule.weekday]),
        ),
    ]
    const days = cron.anyDay ? '' : joined(dayParts, said)
    const week = cron.anyWeekday ? '' : joined(weekParts, said)
    const day = days !== '' && week !== '' ? (cron.bothDays === true ? said.both : said.either)(days, week) : days + week
    const month =
        cron.months.length === 12
            ? ''
            : said.inMonths(
                  joined(
                      cron.months.map((m) => said.monthNames[m - 1]),
                      said,
                  ),
              )
    const lead = day === '' && !recurs ? said.daily(time) : time
    return said.sentence([lead, day, month].filter((part) => part !== ''))
}
