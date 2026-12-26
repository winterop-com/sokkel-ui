'use client'

import { addMonths, startOfDay } from 'date-fns'
import { useState } from 'react'

import { cn } from '../../lib/cn'
import { isoDate } from '../../lib/dates'
import { useLocale, useWords } from '../../lib/words'
import { DateField } from '../DateField'
import { Columns, Stack } from '../Layout'
import { NumberField } from '../NumberField'
import { SelectField } from '../SelectField'
import { intervalOf, isWeekdays, weekdaysOf, WEEKDAYS, type RepeatFrequency, type RepeatRule } from './repeat'
import { REPEAT_FIELD_PART, sayRepeat } from './RepeatField.shared'

export { REPEAT_FIELD_MESSAGES, REPEAT_FIELD_PART, REPEAT_FIELD_WORDS, sayRepeat } from './RepeatField.shared'

export type { RepeatFrequency, RepeatRule } from './repeat'

export interface RepeatFieldWords {
    label: string
    never: string
    daily: string
    weekdays: string
    /** The choice that repeats on the weekday of the first day. */
    weekly: (date: Date) => string
    /** The choice that repeats on the date of the first day, from its number. */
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
    /** The name of the weekdays of a custom weekly rule. */
    on: string
    /** The short name of a weekday on its toggle, with 0 for Sunday. */
    weekday: (day: number) => string
    /** The full name of a weekday, for the label of its toggle. */
    weekdayName: (day: number) => string
    ends: string
    endsNever: string
    endsOn: string
    endsAfter: string
    until: string
    count: string
    /**
     * The rule in a line under the field, without its end. The arguments are:
     *
     * - how often (`weekdays` for Monday to Friday every week)
     * - the interval
     * - the weekdays as a list (`weekdayName`s joined in the locale)
     * - the first day, as a date and as its number in the month
     */
    describe: (frequency: RepeatFrequency | 'weekdays', every: number, days: string, date: Date, day: number) => string
    /** An end after a number of times: once, 10 times. */
    endsCount: (count: number) => string
    /** An end on a last day, from the day as `lastDay` writes it: until 3 March 2027. */
    endsUntil: (day: string) => string
    /** Writes a last day in full, for `endsUntil`. */
    lastDay: (date: Date) => string
    /** The line of the rule with its end after it. */
    withEnd: (line: string, end: string) => string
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

const dayKey = isoDate

const UNITS: readonly RepeatFrequency[] = ['daily', 'weekly', 'monthly', 'yearly']

export interface RepeatFieldProps {
    /** The id of the choice. The other fields use it with a suffix. */
    id: string
    /** The rule, or null for an event that does not repeat. */
    value: RepeatRule | null
    onValueChange: (rule: RepeatRule | null) => void
    /** The first start of the event. Its weekday and its date give the names of the choices. */
    first: Date
    weekStartsOn?: 0 | 1
    /** The day that the calendar of the last day marks as today, as `YYYY-MM-DD`. */
    today?: string
    disabled?: boolean
    className?: string
    words?: Partial<RepeatFieldWords>
}

/**
 * A form field for how an event repeats. The names of the choices come from the first day. The event
 * repeats every day, every weekday, every week on its weekday, every month on its date, or every
 * year on its day. A custom rule repeats after a number of days, weeks, months or years, and a
 * weekly one has a toggle for each weekday.
 *
 * The field then asks for the end: never, on a last day, or after a number of times. A line under
 * the field says the rule in words. The value is a `RepeatRule`, and `repeatDates` gives its times.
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
    const locale = useLocale()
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
                    {sayRepeat(words, value, first, locale, weekStartsOn)}
                </p>
            )}
        </Stack>
    )
}
