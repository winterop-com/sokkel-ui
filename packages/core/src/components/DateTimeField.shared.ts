import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { DateTimeFieldWords } from './DateTimeField'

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
