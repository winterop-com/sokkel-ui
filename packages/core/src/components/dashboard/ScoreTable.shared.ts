import type { WordsPart } from '../../lib/words'
import type { ScoreWords } from './ScoreTable'

export const SCORE_WORDS: ScoreWords = { name: 'Name', noData: 'No data', up: 'Up', down: 'Down', same: 'No change' }

/** Where a catalog holds a score table's words. */
export const SCORE_PART: WordsPart<ScoreWords> = { id: 'score', words: SCORE_WORDS }
