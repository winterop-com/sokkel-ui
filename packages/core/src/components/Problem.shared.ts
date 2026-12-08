import type { WordsPart } from '../lib/words'
import type { ProblemWords } from './Problem'

export const PROBLEM_WORDS: ProblemWords = {
    technical: 'Technical details',
}

/** Where a catalog holds a problem's words. */
export const PROBLEM_PART: WordsPart<ProblemWords> = { id: 'problem', words: PROBLEM_WORDS }
