import type { WordsPart } from '../lib/words'
import type { ComputedFieldWords } from './ComputedField'

export const COMPUTED_FIELD_WORDS: ComputedFieldWords = {
    pending: 'Worked out once the answers it reads are given',
    computed: 'worked out',
}

/** Where a catalog holds a computed field's words. */
export const COMPUTED_FIELD_PART: WordsPart<ComputedFieldWords> = { id: 'computedField', words: COMPUTED_FIELD_WORDS }
