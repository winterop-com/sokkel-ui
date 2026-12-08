import { writeCount } from '../../lib/numbers'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { BoardColumnWords } from './BoardColumn'

export const BOARD_COLUMN_WORDS: BoardColumnWords = {
    limit: (count, limit) => `${writeCount(count)} of a limit of ${writeCount(limit)}`,
    over: (past, limit) => `${writeCount(past)} over the limit of ${writeCount(limit)}`,
    move: (column) => `Move ${column}`,
}

/** Where a catalog holds a board column's words, and the arguments its phrases name. */
export const BOARD_COLUMN_PART: WordsPart<BoardColumnWords> = {
    id: 'boardColumn',
    words: BOARD_COLUMN_WORDS,
    args: { limit: 'count limit', over: 'past limit', move: 'column' },
}

/** A board column's phrases as ICU messages in English, for the catalog. */
export const BOARD_COLUMN_MESSAGES: WordMessages<BoardColumnWords> = {
    limit: '{count} of a limit of {limit}',
    over: '{past} over the limit of {limit}',
    move: 'Move {column}',
}
