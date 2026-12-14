import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { NumberFieldWords } from './NumberField'

export const NUMBER_FIELD_WORDS: NumberFieldWords = {
    ...FIELD_WORDS,
    unreadable: 'Enter a number',
    whole: 'Enter a whole number',
    places: (count) => `Enter at most ${writeCount(count)} ${count === 1 ? 'decimal' : 'decimals'}`,
    example: (sample) => `As in ${sample}.`,
    under: (min) => `Enter ${min} or more`,
    over: (max) => `Enter ${max} or less`,
    use: (bound) => `Use ${bound}`,
    increase: 'Increase',
    decrease: 'Decrease',
}

/** Where a catalog holds a number field's words, and the arguments its phrases name. */
export const NUMBER_FIELD_PART: WordsPart<NumberFieldWords> = {
    id: 'numberField',
    words: NUMBER_FIELD_WORDS,
    args: { places: 'count', example: 'sample', under: 'min', over: 'max', use: 'bound' },
    from: [FIELD_PART],
}

/** A number field's phrases as ICU messages in English, for the catalog. */
export const NUMBER_FIELD_MESSAGES: WordMessages<NumberFieldWords> = {
    places: 'Enter at most {count, plural, one {# decimal} other {# decimals}}',
    example: 'As in {sample}.',
    under: 'Enter {min} or more',
    over: 'Enter {max} or less',
    use: 'Use {bound}',
}
