import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { DateTimeFieldWords } from './DateTimeField'
import type { EntryFieldProps } from './entry'
import { instantOf, wallClockOf } from '../lib/dates'

export const DATE_TIME_FIELD_WORDS: DateTimeFieldWords = {
    ...FIELD_WORDS,
    unreadable: 'Enter a date and time',
    example: (sample) => `As in ${sample}.`,
    under: (min) => `Enter ${min} or later`,
    over: (max) => `Enter ${max} or earlier`,
    use: (bound) => `Use ${bound}`,
    pick: 'Choose a date and time',
    times: 'Times',
    clear: 'Clear',
    periods: ['AM', 'PM'],
}

/** Where a catalog holds a date and time field's words, and the arguments its phrases name. */
export const DATE_TIME_FIELD_PART: WordsPart<DateTimeFieldWords> = {
    id: 'dateTimeField',
    words: DATE_TIME_FIELD_WORDS,
    args: { example: 'sample', under: 'min', over: 'max', use: 'bound' },
    from: [FIELD_PART],
}

/** A date and time field's phrases as ICU messages in English, for the catalog. */
export const DATE_TIME_FIELD_MESSAGES: WordMessages<DateTimeFieldWords> = {
    example: 'As in {sample}.',
    under: 'Enter {min} or later',
    over: 'Enter {max} or earlier',
    use: 'Use {bound}',
}

/** A wall-clock moment for an instant in `zone`, keeping null and undefined; an instant that does not read is none. */
function toWall<T extends string | null | undefined>(instant: T, zone: string, seconds: boolean): string | null | Exclude<T, string> {
    return typeof instant === 'string' ? wallClockOf(instant, zone, seconds) : (instant as Exclude<T, string>)
}

/** The value, limits and handler of a field, changed from instants to the wall clock in `zone` and back. */
export function zoned(field: EntryFieldProps<string>, zone: string, seconds: boolean, day = false): Partial<EntryFieldProps<string>> {
    const wall = <T extends string | null | undefined>(instant: T) => {
        const moment = toWall(instant, zone, seconds)
        return day && typeof moment === 'string' ? moment.slice(0, 10) : moment
    }
    const { onValueChange } = field
    return {
        value: wall(field.value),
        defaultValue: wall(field.defaultValue),
        min: wall(field.min) ?? undefined,
        max: wall(field.max) ?? undefined,
        onValueChange:
            onValueChange === undefined ? undefined : (moment) => onValueChange(moment === null ? null : instantOf(moment, zone)),
    }
}
