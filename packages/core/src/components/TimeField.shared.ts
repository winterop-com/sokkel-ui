import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { TimeFieldWords } from './TimeField'

export const TIME_FIELD_WORDS: TimeFieldWords = {
    ...FIELD_WORDS,
    unreadable: 'Enter a time',
    example: (sample) => `As in ${sample}.`,
    under: (min) => `Enter ${min} or later`,
    over: (max) => `Enter ${max} or earlier`,
    use: (bound) => `Use ${bound}`,
    pick: 'Choose a time',
    clear: 'Clear',
    periods: ['AM', 'PM'],
}

/** Where a catalog holds a time field's words, and the arguments its phrases name. */
export const TIME_FIELD_PART: WordsPart<TimeFieldWords> = {
    id: 'timeField',
    words: TIME_FIELD_WORDS,
    args: { example: 'sample', under: 'min', over: 'max', use: 'bound' },
    from: [FIELD_PART],
}

/** A time field's phrases as ICU messages in English, for the catalog. */
export const TIME_FIELD_MESSAGES: WordMessages<TimeFieldWords> = {
    example: 'As in {sample}.',
    under: 'Enter {min} or later',
    over: 'Enter {max} or earlier',
    use: 'Use {bound}',
}
