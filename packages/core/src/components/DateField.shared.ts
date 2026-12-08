import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { DateFieldWords } from './DateField'

export const DATE_FIELD_WORDS: DateFieldWords = {
    ...FIELD_WORDS,
    unreadable: 'Enter a date',
    example: (sample) => `As in ${sample}.`,
    under: (min) => `Enter ${min} or later`,
    over: (max) => `Enter ${max} or earlier`,
    use: (bound) => `Use ${bound}`,
    pick: 'Choose a date',
    clear: 'Clear',
}

/** Where a catalog holds a date field's words, and the arguments its phrases name. */
export const DATE_FIELD_PART: WordsPart<DateFieldWords> = {
    id: 'dateField',
    words: DATE_FIELD_WORDS,
    args: { example: 'sample', under: 'min', over: 'max', use: 'bound' },
    from: [FIELD_PART],
}

/** A date field's phrases as ICU messages in English, for the catalog. */
export const DATE_FIELD_MESSAGES: WordMessages<DateFieldWords> = {
    example: 'As in {sample}.',
    under: 'Enter {min} or later',
    over: 'Enter {max} or earlier',
    use: 'Use {bound}',
}
