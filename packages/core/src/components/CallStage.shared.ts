import type { WordsPart } from '../lib/words'
import type { CallStageWords } from './CallStage'

export const CALL_STAGE_WORDS: CallStageWords = { label: 'People on the call' }

/** Where a catalog holds a call stage's words. */
export const CALL_STAGE_PART: WordsPart<CallStageWords> = { id: 'callStage', words: CALL_STAGE_WORDS }
