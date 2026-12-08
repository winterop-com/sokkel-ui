import type { WordsPart } from '../lib/words'
import type { ConsequenceListWords } from './ConsequenceList'

export const CONSEQUENCE_LIST_WORDS: ConsequenceListWords = { heading: 'Also deleted', changed: 'What this changes' }

/** Where a catalog holds a consequence list's words. */
export const CONSEQUENCE_LIST_PART: WordsPart<ConsequenceListWords> = { id: 'consequenceList', words: CONSEQUENCE_LIST_WORDS }
