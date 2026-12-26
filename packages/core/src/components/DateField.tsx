'use client'

import { CalendarDays } from 'lucide-react'

import { formatDate, isBefore, isoDate, ISO_DATE, readDate, type DateFormat } from '../lib/dates'
import { useWords } from '../lib/words'
import { TypedField, type EntryFieldProps } from './entry'
import { type FieldWords } from './Field'
import { DayPick } from './day-pick'
import { prefetchCalendar } from './day-pick.shared'
import { Picker, useOpen } from './pickers'
import { DATE_FIELD_PART } from './DateField.shared'
import { zoned } from './DateTimeField.shared'

export { DATE_FIELD_MESSAGES, DATE_FIELD_PART, DATE_FIELD_WORDS } from './DateField.shared'

export type { EntryFieldProps } from './entry'

/** The words of a date field. Each limit and example is in the format of the field. */
export interface DateFieldWords extends FieldWords {
    /** The text when the typed text is not a date. */
    unreadable: string
    /** An example of how to write a date, from a date in that form. */
    example: (sample: string) => string
    /** The text for a date before `min`. */
    under: (min: string) => string
    /** The text for a date after `max`. */
    over: (max: string) => string
    /** The action that sets the date to the limit that it passed. */
    use: (bound: string) => string
    /** The button that opens the calendar. */
    pick: string
    /** The button that clears the field. */
    clear: string
}

export interface DateFieldProps extends EntryFieldProps<string> {
    /** The format of the date, for reading and writing. The default is `YYYY-MM-DD`. Another example is `DD.MM.YYYY`. */
    format?: DateFormat
    /** The day that the calendar marks as today, as `YYYY-MM-DD`. The default is the day of the clock. */
    today?: string
    /** The first day of the week in the calendar: 1 for Monday, 0 for Sunday. */
    weekStartsOn?: 0 | 1
    /** The IANA zone of the day when `valueAs="instant"`: `Europe/Oslo`, `UTC`. */
    zone?: string
    /**
     * The type of the value. `day` is a day with no zone (`2026-11-09`). `instant` is an ISO 8601
     * instant. The field reads it as its day in `zone`, and returns the first moment of that day
     * there (`2026-11-08T23:00:00Z` for 9 November in Oslo). The value, `min` and `max` are then
     * instants.
     */
    valueAs?: 'day' | 'instant'
    /** Whether the calendar is open, when the app controls it with `onOpenChange`. */
    open?: boolean
    /** Whether the calendar is open at the start, when there is no `open`. */
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<DateFieldWords>
}

/**
 * A field for a date that the user types in one format, or picks from a calendar beside it. The
 * value is a day with no time and no zone, `YYYY-MM-DD`, for any `format` of the field. The field
 * reads the typed text only in that format, but it always accepts a pasted ISO date. When the user
 * leaves the field, it writes the date again in the format.
 *
 * Text that is not a date makes the value null, and the field says so. The field keeps a date
 * outside `min` and `max` and says so, with an action that sets the date to the limit. The calendar
 * offers no such date. An optional field has a clear button. With `valueAs="instant"`, the value is
 * an instant: the field shows its day in `zone`, and returns the first moment of that day there.
 *
 * The calendar and its date library load the first time that the pointer or the focus gets to the
 * field. Thus a page without a date field does not load them. Alt and the down arrow open the
 * calendar from the input.
 */
export function DateField({
    format = ISO_DATE,
    today,
    weekStartsOn,
    zone,
    valueAs = 'day',
    open,
    defaultOpen,
    onOpenChange,
    words: said,
    placeholder,
    ...given
}: DateFieldProps) {
    const words = useWords(DATE_FIELD_PART, said)
    const field = valueAs === 'instant' && zone !== undefined ? { ...given, ...zoned(given, zone, false, true) } : given
    const [opened, setOpened] = useOpen(open, defaultOpen, onOpenChange)
    return (
        <TypedField
            {...field}
            placeholder={placeholder ?? format.toLowerCase()}
            read={(text) => readDate(text, format)}
            write={(value) => formatDate(value, format)}
            before={isBefore}
            unreadable={() => ({
                tone: 'critical',
                text: words.unreadable,
                detail: words.example(formatDate(field.min ?? today ?? isoDate(new Date()), format)),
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
            end={(entry, frame) => (
                <Picker
                    label={words.pick}
                    icon={<CalendarDays className="size-3.5" aria-hidden />}
                    anchor={frame}
                    open={opened}
                    onOpenChange={setOpened}
                >
                    <DayPick
                        value={entry.value}
                        min={field.min}
                        max={field.max}
                        today={today}
                        weekStartsOn={weekStartsOn}
                        onSelect={(day) => {
                            entry.set(day)
                            setOpened(false)
                        }}
                    />
                </Picker>
            )}
        />
    )
}
