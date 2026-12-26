'use client'

import { CalendarClock } from 'lucide-react'

import {
    fitSeconds,
    formatDateTime,
    isBefore,
    isoDate,
    ISO_DATE,
    readDateTime,
    timesOfDay,
    type DateFormat,
    type TimeFormat,
} from '../lib/dates'
import { TypedField, type EntryFieldProps } from './entry'
import { type FieldWords } from './Field'
import { DayPick } from './day-pick'
import { prefetchCalendar } from './day-pick.shared'
import { Picker, TimeList, useOpen } from './pickers'
import { useWords } from '../lib/words'
import { DATE_TIME_FIELD_PART, zoned } from './DateTimeField.shared'

export { DATE_TIME_FIELD_MESSAGES, DATE_TIME_FIELD_PART, DATE_TIME_FIELD_WORDS, zoned } from './DateTimeField.shared'

export type { EntryFieldProps } from './entry'

/** The words of a date and time field. Each limit and example is in the form that the field writes. */
export interface DateTimeFieldWords extends FieldWords {
    /** The text when the typed text is not a date and a time. */
    unreadable: string
    /** An example of how to write a date and time, from one in that form. */
    example: (sample: string) => string
    /** The text for a moment before `min`. */
    under: (min: string) => string
    /** The text for a moment after `max`. */
    over: (max: string) => string
    /** The action that sets the moment to the limit that it passed. */
    use: (bound: string) => string
    /** The button that opens the calendar and the times. */
    pick: string
    /** The list of times beside the calendar. */
    times: string
    /** The button that clears the field. */
    clear: string
    /** The words of the 12-hour clock for before and after noon. */
    periods: readonly [string, string]
}

export interface DateTimeFieldProps extends EntryFieldProps<string> {
    /** The format of the date, for reading and writing. The default is `YYYY-MM-DD`. Another example is `DD.MM.YYYY`. */
    format?: DateFormat
    /** The clock of the field: 24-hour (`14:30`) or 12-hour (`2:30 PM`). The value is the same. */
    clock?: 12 | 24
    /** Whether the time includes seconds: `YYYY-MM-DDTHH:mm:ss`. */
    seconds?: boolean
    /** The number of minutes between the times in the list. */
    step?: number
    /**
     * The zone of the moment, as text after it: `UTC`, `Europe/Oslo`. It is only text, unless
     * `valueAs="instant"`. Then it is the IANA zone for the change to and from the wall clock.
     */
    zone?: string
    /** The text after the moment in place of `zone`, such as `Oslo time`. */
    zoneLabel?: string
    /**
     * The type of the value. `wall` is a time on the wall clock with no zone (`2026-11-09T02:00`). `instant`
     * is an ISO 8601 instant (`2026-11-09T01:00:00Z`), which the field shows on the wall clock in `zone`. The
     * value, `min` and `max` are then instants.
     *
     * With `instant`, the field handles the changes of offset. A time that the clock skips moves forward by
     * the gap, and a time that occurs twice is the first one.
     */
    valueAs?: 'wall' | 'instant'
    /**
     * The day that the calendar marks as today, as `YYYY-MM-DD`. The default is the day of the clock. If the
     * user picks a time before a day, the value gets this day.
     */
    today?: string
    /** The first day of the week in the calendar: 1 for Monday, 0 for Sunday. */
    weekStartsOn?: 0 | 1
    /** Whether the picker is open, when the app controls it with `onOpenChange`. */
    open?: boolean
    /** Whether the picker is open at the start, when there is no `open`. */
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<DateTimeFieldWords>
}

/**
 * A field for a date and a time together, with a calendar and a list of times beside it. The value is a
 * moment on the wall clock with no zone, `YYYY-MM-DDTHH:mm` (with `:ss` when `seconds`), as in an HTML
 * `datetime-local` input. The app knows the zone, and names it with `zone`. With `valueAs="instant"`, the
 * value is an instant in place of this, and the field changes it to and from the wall clock in `zone`.
 *
 * The date is in `format` and the time is on the clock of the field, with a space between them. Text that is
 * not both makes the value null, and the field says so. The field keeps a moment outside `min` and `max` and
 * says so, with an action that sets it to the limit. The picker offers no such moment.
 *
 * When the user picks a day, the time stays, and the picker stays open for the time. If there is no time, it
 * is midnight, moved to within the limits. When the user picks a time, the picker closes. The calendar loads
 * the first time that the pointer or the focus gets to the field.
 */
export function DateTimeField({
    format = ISO_DATE,
    clock = 24,
    seconds = false,
    step = 30,
    zone,
    zoneLabel,
    valueAs = 'wall',
    today,
    weekStartsOn,
    open,
    defaultOpen,
    onOpenChange,
    words: said,
    placeholder,
    ...given
}: DateTimeFieldProps) {
    const words = useWords(DATE_TIME_FIELD_PART, said)
    const time: TimeFormat = { clock, seconds, periods: words.periods }
    const field = valueAs === 'instant' && zone !== undefined ? { ...given, ...zoned(given, zone, seconds) } : given
    const [opened, setOpened] = useOpen(open, defaultOpen, onOpenChange)
    const [min, max] = [fitSeconds(field.min, seconds), fitSeconds(field.max, seconds)]
    const within = (moment: string) =>
        min !== undefined && isBefore(moment, min) ? min : max !== undefined && isBefore(max, moment) ? max : moment
    const write = (value: string) => formatDateTime(value, format, time)
    return (
        <TypedField
            {...field}
            min={min}
            max={max}
            placeholder={placeholder ?? `${format.toLowerCase()} ${clock === 24 ? 'hh:mm' : `h:mm ${words.periods[0]}`}`}
            suffix={zoneLabel ?? zone}
            read={(text) => readDateTime(text, format, time)}
            write={write}
            before={isBefore}
            unreadable={() => ({
                tone: 'critical',
                text: words.unreadable,
                detail: words.example(write(`${(min ?? today ?? isoDate(new Date())).slice(0, 10)}T${seconds ? '14:30:00' : '14:30'}`)),
            })}
            bounds={words}
            fieldWords={words}
            clear={words.clear}
            onReach={prefetchCalendar}
            onKeyDown={(event) => {
                if (!event.altKey || event.key !== 'ArrowDown') return
                event.preventDefault()
                setOpened(true)
            }}
            end={(entry, frame) => {
                const day = entry.value?.slice(0, 10) ?? null
                return (
                    <Picker
                        label={words.pick}
                        icon={<CalendarClock className="size-3.5" aria-hidden />}
                        anchor={frame}
                        open={opened}
                        onOpenChange={setOpened}
                        className="max-sm:flex-col sm:flex-row"
                    >
                        <DayPick
                            value={day}
                            min={min?.slice(0, 10)}
                            max={max?.slice(0, 10)}
                            today={today}
                            weekStartsOn={weekStartsOn}
                            onSelect={(picked) =>
                                entry.set(within(`${picked}T${entry.value?.slice(11) ?? (seconds ? '00:00:00' : '00:00')}`))
                            }
                        />
                        <div className="relative border-border max-sm:h-40 max-sm:border-t sm:w-28 sm:border-l">
                            <TimeList
                                value={entry.value?.slice(11) ?? null}
                                times={timesOfDay(step)}
                                format={time}
                                label={words.times}
                                disabled={(at) => day !== null && within(`${day}T${at}`) !== `${day}T${at}`}
                                className="absolute inset-0"
                                onSelect={(at) => {
                                    entry.set(within(`${day ?? today ?? isoDate(new Date())}T${fitSeconds(at, seconds)}`))
                                    setOpened(false)
                                }}
                            />
                        </div>
                    </Picker>
                )
            }}
        />
    )
}
