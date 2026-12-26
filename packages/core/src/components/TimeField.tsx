'use client'

import { Clock } from 'lucide-react'

import { fitSeconds, formatTime, isBefore, readTime, timesOfDay, type TimeFormat } from '../lib/dates'
import { TypedField, type EntryFieldProps } from './entry'
import { type FieldWords } from './Field'
import { Picker, TimeList, useOpen } from './pickers'
import { useWords } from '../lib/words'
import { TIME_FIELD_PART } from './TimeField.shared'

export { TIME_FIELD_MESSAGES, TIME_FIELD_PART, TIME_FIELD_WORDS } from './TimeField.shared'

export type { EntryFieldProps } from './entry'

/** The words of a time field. The field gives each limit and example in its own time format. */
export interface TimeFieldWords extends FieldWords {
    /** The message when the typed text is not a time. */
    unreadable: string
    /** How to write a time, with an example. */
    example: (sample: string) => string
    /** The message for a time before `min`. */
    under: (min: string) => string
    /** The message for a time after `max`. */
    over: (max: string) => string
    /** The action that changes the time to the limit that it is outside. */
    use: (bound: string) => string
    /** The button that opens the list of times. */
    pick: string
    /** The button that empties the field. */
    clear: string
    /** The words of the 12-hour clock for before and after noon. */
    periods: readonly [string, string]
}

export interface TimeFieldProps extends EntryFieldProps<string> {
    /** The clock of the text: 24-hour (`14:30`) or 12-hour (`2:30 PM`). The value is the same. */
    clock?: 12 | 24
    /** Whether the time includes seconds: `HH:mm:ss`. */
    seconds?: boolean
    /** The number of minutes between the times in the list. */
    step?: number
    /** The time zone of the time, which shows after it: `UTC`. It is only text, and the value has no time zone. */
    zone?: string
    /** Whether the list of times is open, when the app controls it with `onOpenChange`. */
    open?: boolean
    /** Whether the list is open at the start, when there is no `open`. */
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<TimeFieldWords>
}

/**
 * A time of day that the user types on a 24-hour or a 12-hour clock, or selects from a list beside
 * it. The value is a local time without a time zone, `HH:mm` (or `HH:mm:ss` with `seconds`), for
 * both clocks. The field reads `930`, `9.30` and `9:30 pm`. For text that is not a time, the value
 * is null and a message shows.
 *
 * A time outside `min` and `max` stays, with a message and an action that changes it to the limit.
 * The list has only the times between them, one for every `step` minutes. `zone` shows the name of
 * the time zone after the input. An optional field has a clear button.
 */
export function TimeField({
    clock = 24,
    seconds = false,
    step = 30,
    zone,
    open,
    defaultOpen,
    onOpenChange,
    words: said,
    placeholder,
    ...field
}: TimeFieldProps) {
    const words = useWords(TIME_FIELD_PART, said)
    const format: TimeFormat = { clock, seconds, periods: words.periods }
    const [opened, setOpened] = useOpen(open, defaultOpen, onOpenChange)
    const [min, max] = [fitSeconds(field.min, seconds), fitSeconds(field.max, seconds)]
    const times = timesOfDay(step).filter(
        (time) => (min === undefined || !isBefore(time, min)) && (max === undefined || !isBefore(max, time)),
    )
    return (
        <TypedField
            {...field}
            min={min}
            max={max}
            placeholder={placeholder ?? (clock === 24 ? (seconds ? 'hh:mm:ss' : 'hh:mm') : `h:mm ${words.periods[0]}`)}
            suffix={zone}
            read={(text) => readTime(text, format)}
            write={(value) => formatTime(value, format)}
            before={isBefore}
            unreadable={() => ({
                tone: 'critical',
                text: words.unreadable,
                detail: words.example(formatTime(seconds ? '14:30:00' : '14:30', format)),
            })}
            bounds={words}
            fieldWords={words}
            clear={words.clear}
            onKeyDown={(event) => {
                if (!event.altKey || event.key !== 'ArrowDown') return
                event.preventDefault()
                setOpened(true)
            }}
            end={(entry, frame) => (
                <Picker
                    label={words.pick}
                    icon={<Clock className="size-3.5" aria-hidden />}
                    anchor={frame}
                    open={opened}
                    onOpenChange={setOpened}
                >
                    <TimeList
                        value={entry.value}
                        times={times}
                        format={format}
                        label={words.pick}
                        autoFocus
                        className="max-h-64 w-32"
                        onSelect={(time) => {
                            entry.set(seconds ? `${time}:00` : time)
                            setOpened(false)
                        }}
                    />
                </Picker>
            )}
        />
    )
}
