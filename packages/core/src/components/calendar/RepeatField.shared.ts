import { writeCount } from '../../lib/numbers'
import { type RepeatFrequency, ordinal, type RepeatRule, isWeekdays, weekdaysOf, intervalOf, lastDayOf } from './repeat'
import { writeDay } from '../../lib/dates'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { RepeatFieldWords } from './RepeatField'

const SHORT_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const DAY_IN_YEAR: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' }

/** Every how many, in English: `Every week`, `Every 2 weeks`. */
const everyUnit = (every: number, unit: string) => (every === 1 ? `Every ${unit}` : `Every ${writeCount(every)} ${unit}s`)

/** The rule's line in English, as `describe` says it. */
function describe(frequency: RepeatFrequency | 'weekdays', every: number, days: string, date: Date, day: number): string {
    if (frequency === 'weekdays') return 'Every weekday'
    if (frequency === 'weekly') return `${everyUnit(every, 'week')} on ${days}`
    if (frequency === 'monthly') return `${everyUnit(every, 'month')} on the ${ordinal(day)}`
    if (frequency === 'yearly') return `${everyUnit(every, 'year')} on ${writeDay(date, DAY_IN_YEAR)}`
    return everyUnit(every, 'day')
}

export const REPEAT_FIELD_WORDS: RepeatFieldWords = {
    label: 'Repeats',
    never: 'Does not repeat',
    daily: 'Every day',
    weekdays: 'Every weekday',
    weekly: (date) => `Every week on ${writeDay(date, { weekday: 'long' })}`,
    monthly: (day) => `Every month on the ${ordinal(day)}`,
    yearly: (date) => `Every year on ${writeDay(date, DAY_IN_YEAR)}`,
    custom: 'Custom',
    every: 'Every',
    period: 'Period',
    days: (count) => (count === 1 ? 'day' : 'days'),
    weeks: (count) => (count === 1 ? 'week' : 'weeks'),
    months: (count) => (count === 1 ? 'month' : 'months'),
    years: (count) => (count === 1 ? 'year' : 'years'),
    on: 'On',
    weekday: (day) => SHORT_DAYS[Number(day)] ?? '',
    weekdayName: (day) => DAY_NAMES[Number(day)] ?? '',
    ends: 'Ends',
    endsNever: 'Never',
    endsOn: 'On a day',
    endsAfter: 'After a number of times',
    until: 'Last day',
    count: 'Times',
    describe,
    endsCount: (count) => (count === 1 ? 'once' : `${count.toLocaleString('en-US')} times`),
    endsUntil: (day) => `until ${day}`,
    lastDay: (date) => writeDay(date, { month: 'long', day: 'numeric', year: 'numeric' }),
    withEnd: (line, end) => `${line}, ${end}`,
}

/** Where a catalog holds a repeat field's words, and the arguments its phrases name. */
export const REPEAT_FIELD_PART: WordsPart<RepeatFieldWords> = {
    id: 'repeatField',
    words: REPEAT_FIELD_WORDS,
    args: {
        weekly: 'date',
        monthly: 'day',
        yearly: 'date',
        weekday: 'day',
        weekdayName: 'day',
        describe: 'frequency every days date day',
        lastDay: 'date',
        days: 'count',
        weeks: 'count',
        months: 'count',
        years: 'count',
        endsCount: 'count',
        endsUntil: 'day',
        withEnd: 'line end',
    },
}

/** A repeat field's phrases as ICU messages in English, for the catalog. */
export const REPEAT_FIELD_MESSAGES: WordMessages<RepeatFieldWords> = {
    weekly: 'Every week on {date, date, ::EEEE}',
    monthly: 'Every month on the {day, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}',
    yearly: 'Every year on {date, date, ::MMMMd}',
    days: '{count, plural, one {day} other {days}}',
    weeks: '{count, plural, one {week} other {weeks}}',
    months: '{count, plural, one {month} other {months}}',
    years: '{count, plural, one {year} other {years}}',
    weekday: '{day, select, 0 {Su} 1 {Mo} 2 {Tu} 3 {We} 4 {Th} 5 {Fr} 6 {Sa} other {}}',
    weekdayName: '{day, select, 0 {Sunday} 1 {Monday} 2 {Tuesday} 3 {Wednesday} 4 {Thursday} 5 {Friday} 6 {Saturday} other {}}',
    describe:
        '{frequency, select, weekdays {Every weekday} weekly {{every, plural, one {Every week} other {Every # weeks}} on {days}} monthly {{every, plural, one {Every month} other {Every # months}} on the {day, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}} yearly {{every, plural, one {Every year} other {Every # years}} on {date, date, ::MMMMd}} other {{every, plural, one {Every day} other {Every # days}}}}',
    endsCount: '{count, plural, one {once} other {# times}}',
    endsUntil: 'until {day}',
    lastDay: '{date, date, ::MMMMdyyyy}',
    withEnd: '{line}, {end}',
}

/**
 * A rule with its end, in the words of a repeat field, as in the line under the field:
 * `Every week on Monday and Thursday, until March 3, 2027`. `locale` sets how the weekdays join in
 * a list.
 */
export function sayRepeat(words: RepeatFieldWords, rule: RepeatRule, first: Date, locale = 'en-US', weekStartsOn: 0 | 1 = 1): string {
    const frequency = isWeekdays(rule, first) ? 'weekdays' : rule.frequency
    const days = new Intl.ListFormat(locale, { type: 'conjunction' }).format(
        weekdaysOf(rule, first, weekStartsOn).map((day) => words.weekdayName(day)),
    )
    const line = words.describe(frequency, intervalOf(rule), days, first, first.getDate())
    const last = lastDayOf(rule)
    if (last !== undefined) return words.withEnd(line, words.endsUntil(words.lastDay(last)))
    if (rule.count !== undefined) return words.withEnd(line, words.endsCount(rule.count))
    return line
}
