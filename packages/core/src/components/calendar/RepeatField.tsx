import { addMonths, format, startOfDay } from 'date-fns'
import { useState } from 'react'

import { cn } from '../../lib/cn'
import { useWords, type WordMessages, type WordsPart } from '../../lib/words'
import { DateField } from '../DateField'
import { Columns, Stack } from '../Layout'
import { NumberField } from '../NumberField'
import { SelectField } from '../SelectField'
import {
    intervalOf,
    lastDayOf,
    isWeekdays,
    ordinal,
    weekdaysOf,
    WEEKDAYS,
    repeatLine,
    type RepeatFrequency,
    type RepeatRule,
} from './repeat'

export type { RepeatFrequency, RepeatRule } from './repeat'

export interface RepeatFieldWords {
    label: string
    never: string
    daily: string
    weekdays: string
    /** The choice that repeats on the first day's weekday. */
    weekly: (date: Date) => string
    /** The choice that repeats on the first day's date, given as its number. */
    monthly: (day: number) => string
    /** The choice that repeats on the first day. */
    yearly: (date: Date) => string
    custom: string
    every: string
    period: string
    days: (count: number) => string
    weeks: (count: number) => string
    months: (count: number) => string
    years: (count: number) => string
    /** What the weekdays of a custom weekly rule are called. */
    on: string
    /** A weekday's short name on its toggle, 0 for Sunday. */
    weekday: (day: number) => string
    /** A weekday's full name, for its toggle's label. */
    weekdayName: (day: number) => string
    ends: string
    endsNever: string
    endsOn: string
    endsAfter: string
    until: string
    count: string
    /** The rule in a line under the field, without its end. */
    describe: (rule: RepeatRule, first: Date) => string
    /** An end after a number of times, by how many: once, 10 times. */
    endsCount: (count: number) => string
    /** An end on a last day, by the day as `lastDay` writes it: until 3 March 2027. */
    endsUntil: (day: string) => string
    /** A last day written out, for `endsUntil`. */
    lastDay: (date: Date) => string
    /** The rule's line with its end after it. */
    withEnd: (line: string, end: string) => string
}

/** A weekday's date in the week of 4 January 2026, a Sunday, for its name. */
const weekdayDate = (day: number) => new Date(2026, 0, 4 + day)

export const REPEAT_FIELD_WORDS: RepeatFieldWords = {
    label: 'Repeats',
    never: 'Does not repeat',
    daily: 'Every day',
    weekdays: 'Every weekday',
    weekly: (date) => `Every week on ${format(date, 'EEEE')}`,
    monthly: (day) => `Every month on the ${ordinal(day)}`,
    yearly: (date) => `Every year on ${format(date, 'd MMMM')}`,
    custom: 'Custom',
    every: 'Every',
    period: 'Period',
    days: (count) => (count === 1 ? 'day' : 'days'),
    weeks: (count) => (count === 1 ? 'week' : 'weeks'),
    months: (count) => (count === 1 ? 'month' : 'months'),
    years: (count) => (count === 1 ? 'year' : 'years'),
    on: 'On',
    weekday: (day) => format(weekdayDate(day), 'EEEEEE'),
    weekdayName: (day) => format(weekdayDate(day), 'EEEE'),
    ends: 'Ends',
    endsNever: 'Never',
    endsOn: 'On a day',
    endsAfter: 'After a number of times',
    until: 'Last day',
    count: 'Times',
    describe: (rule, first) => repeatLine(rule, first),
    endsCount: (count) => (count === 1 ? 'once' : `${count.toLocaleString('en-US')} times`),
    endsUntil: (day) => `until ${day}`,
    lastDay: (date) => format(date, 'd MMMM yyyy'),
    withEnd: (line, end) => `${line}, ${end}`,
}

/** Where a catalog holds a repeat field's words, and the arguments its phrases name. */
export const REPEAT_FIELD_PART: WordsPart<RepeatFieldWords> = {
    id: 'repeatField',
    words: REPEAT_FIELD_WORDS,
    args: {
        weekly: 'date',
        monthly: 'day',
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
    yearly: null,
    days: '{count, plural, one {day} other {days}}',
    weeks: '{count, plural, one {week} other {weeks}}',
    months: '{count, plural, one {month} other {months}}',
    years: '{count, plural, one {year} other {years}}',
    weekday: null,
    weekdayName: null,
    describe: null,
    endsCount: '{count, plural, one {once} other {# times}}',
    endsUntil: 'until {day}',
    lastDay: null,
    withEnd: '{line}, {end}',
}

/** The rule's line with its end, in the field's words. */
function sayRule(words: RepeatFieldWords, rule: RepeatRule, first: Date): string {
    const line = words.describe(rule, first)
    const last = lastDayOf(rule)
    if (last !== undefined) return words.withEnd(line, words.endsUntil(words.lastDay(last)))
    if (rule.count !== undefined) return words.withEnd(line, words.endsCount(rule.count))
    return line
}

type Choice = 'never' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly' | 'custom'
type Ends = 'never' | 'on' | 'after'

/** The rule each ready choice makes, before its end. */
const READY: Record<Exclude<Choice, 'never' | 'custom'>, RepeatRule> = {
    daily: { frequency: 'daily' },
    weekdays: { frequency: 'weekly', weekdays: WEEKDAYS },
    weekly: { frequency: 'weekly' },
    monthly: { frequency: 'monthly' },
    yearly: { frequency: 'yearly' },
}

/** Which ready choice a rule is, or custom for any other. */
function choiceOf(rule: RepeatRule | null, first: Date): Choice {
    if (rule === null) return 'never'
    if (intervalOf(rule) !== 1) return 'custom'
    if (rule.frequency !== 'weekly') return rule.frequency
    if (isWeekdays(rule, first)) return 'weekdays'
    const days = weekdaysOf(rule, first)
    return days.length === 1 && days[0] === first.getDay() ? 'weekly' : 'custom'
}

const dayKey = (date: Date) => format(date, 'yyyy-MM-dd')

const UNITS: readonly RepeatFrequency[] = ['daily', 'weekly', 'monthly', 'yearly']

export interface RepeatFieldProps {
    /** The choice's id; the other fields take it with a suffix. */
    id: string
    /** The rule, or null for an event that does not repeat. */
    value: RepeatRule | null
    onValueChange: (rule: RepeatRule | null) => void
    /** The event's first start, which the choices are named from: its weekday, its date. */
    first: Date
    weekStartsOn?: 0 | 1
    /** The day the last day's calendar marks as today, as `YYYY-MM-DD`. */
    today?: string
    disabled?: boolean
    className?: string
    words?: Partial<RepeatFieldWords>
}

/**
 * How an event repeats, as a form asks it: a choice named from its first day (every day, every
 * weekday, every week on its weekday, every month on its date, every year on its day), or a custom
 * rule of every so many days, weeks, months or years, a weekly one on the weekdays toggled; then
 * when it ends (never, on a last day, or after a number of times), and the rule said in a line under
 * it. The value is a `RepeatRule`, which `repeatDates` turns into the times it falls on.
 */
export function RepeatField({
    id,
    value,
    onValueChange,
    first,
    weekStartsOn = 1,
    today,
    disabled = false,
    className,
    words: given,
}: RepeatFieldProps) {
    const words = useWords(REPEAT_FIELD_PART, given)
    const [customOpen, setCustomOpen] = useState(false)
    const ready = choiceOf(value, first)
    const choice: Choice = value !== null && customOpen ? 'custom' : ready
    const ends: Ends = value?.until !== undefined ? 'on' : value?.count !== undefined ? 'after' : 'never'
    const every = value === null ? 1 : intervalOf(value)
    const unitWord = (unit: RepeatFrequency, count: number) =>
        ({ daily: words.days, weekly: words.weeks, monthly: words.months, yearly: words.years })[unit](count)
    const order = Array.from({ length: 7 }, (_, index) => (index + weekStartsOn) % 7)
    const chosenDays = value === null ? [] : weekdaysOf(value, first, weekStartsOn)

    /** The rule with its end kept from the one before. */
    const withEnd = (rule: RepeatRule): RepeatRule => ({
        ...rule,
        ...(value?.until === undefined ? {} : { until: value.until }),
        ...(value?.count === undefined ? {} : { count: value.count }),
    })
    const choose = (next: Choice) => {
        setCustomOpen(next === 'custom')
        if (next === 'never') onValueChange(null)
        else if (next === 'custom') onValueChange(value ?? { frequency: 'weekly', weekdays: [first.getDay()] })
        else onValueChange(withEnd(READY[next]))
    }
    const change = (patch: Partial<RepeatRule>) => {
        if (value === null) return
        const next: RepeatRule = { ...value, ...patch }
        for (const key of Object.keys(patch) as (keyof RepeatRule)[]) if (patch[key] === undefined) delete next[key]
        onValueChange(next)
    }
    const end = (next: Ends) =>
        change(
            next === 'on'
                ? { until: dayKey(addMonths(startOfDay(first), 1)), count: undefined }
                : next === 'after'
                  ? { count: 10, until: undefined }
                  : { until: undefined, count: undefined },
        )
    const toggle = (day: number) => {
        const next = chosenDays.includes(day) ? chosenDays.filter((one) => one !== day) : [...chosenDays, day]
        if (next.length > 0) change({ weekdays: next })
    }

    return (
        <Stack gap="md" className={className} data-slot="repeat-field">
            <SelectField
                id={id}
                label={words.label}
                value={choice}
                onValueChange={(next) => choose(next as Choice)}
                disabled={disabled}
                options={[
                    { value: 'never', label: words.never },
                    { value: 'daily', label: words.daily },
                    { value: 'weekdays', label: words.weekdays },
                    { value: 'weekly', label: words.weekly(first) },
                    { value: 'monthly', label: words.monthly(first.getDate()) },
                    { value: 'yearly', label: words.yearly(first) },
                    { value: 'custom', label: words.custom },
                ]}
            />
            {value !== null && choice === 'custom' && (
                <Columns count={2} min="sm" fields>
                    <NumberField
                        id={`${id}-every`}
                        label={words.every}
                        value={every}
                        onValueChange={(next) => next !== null && change({ interval: next === 1 ? undefined : next })}
                        min={1}
                        max={99}
                        integer
                        stepper
                        required
                        disabled={disabled}
                    />
                    <SelectField
                        id={`${id}-period`}
                        label={words.period}
                        value={value.frequency}
                        onValueChange={(next) => change({ frequency: next as RepeatFrequency })}
                        disabled={disabled}
                        options={UNITS.map((unit) => ({ value: unit, label: unitWord(unit, every) }))}
                    />
                </Columns>
            )}
            {value !== null && choice === 'custom' && value.frequency === 'weekly' && (
                <div className="flex flex-col gap-2">
                    <span id={`${id}-on`} className="text-sm font-medium">
                        {words.on}
                    </span>
                    <div role="group" aria-labelledby={`${id}-on`} className="flex flex-wrap gap-1.5">
                        {order.map((day) => {
                            const on = chosenDays.includes(day)
                            return (
                                <button
                                    key={day}
                                    type="button"
                                    aria-pressed={on}
                                    aria-label={words.weekdayName(day)}
                                    disabled={disabled}
                                    onClick={() => toggle(day)}
                                    className={cn(
                                        'flex size-8 items-center justify-center rounded-full border text-xs font-medium transition-colors outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid disabled:opacity-disabled',
                                        on
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-input bg-field text-foreground hover:bg-hover',
                                    )}
                                >
                                    {words.weekday(day)}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}
            {value !== null && (
                <Columns count={2} min="sm" fields>
                    <SelectField
                        id={`${id}-ends`}
                        label={words.ends}
                        value={ends}
                        onValueChange={(next) => end(next as Ends)}
                        disabled={disabled}
                        options={[
                            { value: 'never', label: words.endsNever },
                            { value: 'on', label: words.endsOn },
                            { value: 'after', label: words.endsAfter },
                        ]}
                    />
                    {ends === 'on' && (
                        <DateField
                            id={`${id}-until`}
                            label={words.until}
                            value={value.until ?? null}
                            onValueChange={(next) => next !== null && change({ until: next })}
                            min={dayKey(first)}
                            today={today}
                            weekStartsOn={weekStartsOn}
                            required
                            disabled={disabled}
                        />
                    )}
                    {ends === 'after' && (
                        <NumberField
                            id={`${id}-count`}
                            label={words.count}
                            value={value.count ?? null}
                            onValueChange={(next) => next !== null && change({ count: next })}
                            min={1}
                            max={999}
                            integer
                            stepper
                            required
                            disabled={disabled}
                        />
                    )}
                </Columns>
            )}
            {value !== null && (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                    {sayRule(words, value, first)}
                </p>
            )}
        </Stack>
    )
}
