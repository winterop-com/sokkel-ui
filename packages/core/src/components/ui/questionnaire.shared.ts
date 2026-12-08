import type { WordsPart } from '../../lib/words'
import type { QuestionnaireWords } from './questionnaire'

export const QUESTIONNAIRE_WORDS: QuestionnaireWords = { previous: 'Previous', skip: 'Skip', next: 'Next', submit: 'Submit' }

/** Where a catalog holds a questionnaire's words. */
export const QUESTIONNAIRE_PART: WordsPart<QuestionnaireWords> = { id: 'questionnaire', words: QUESTIONNAIRE_WORDS }
