import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart } from '../lib/words'
import type { YesNoFieldWords } from './YesNoField'

export const YES_NO_FIELD_WORDS: YesNoFieldWords = { yes: 'Yes', no: 'No', clear: 'Clear', unanswered: 'Not answered', ...FIELD_WORDS }

/** Where a catalog holds a yes-no field's words. */
export const YES_NO_FIELD_PART: WordsPart<YesNoFieldWords> = { id: 'yesNoField', words: YES_NO_FIELD_WORDS, from: [FIELD_PART] }
