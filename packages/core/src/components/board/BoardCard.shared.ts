import { writeDay } from '../../lib/dates'
import { writeCount } from '../../lib/numbers'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { BoardCardWords } from './BoardCard'

export const BOARD_CARD_WORDS: BoardCardWords = {
    menu: 'More actions',
    due: (date) => writeDay(date, { month: 'short', day: 'numeric' }),
    dueTitle: (date, overdue) =>
        `${overdue ? 'Overdue, was due' : 'Due'} ${writeDay(date, { weekday: 'long', month: 'long', day: 'numeric' })}`,
    comments: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'comment' : 'comments'}`,
    checklist: (done, total) => `${writeCount(done)} of ${writeCount(total)} checklist items done`,
    assignee: (name) => `Assigned to ${name}`,
    move: (card) => `Move ${card}`,
}

/** Where a catalog holds a board card's words, and the arguments its phrases name. */
export const BOARD_CARD_PART: WordsPart<BoardCardWords> = {
    id: 'boardCard',
    words: BOARD_CARD_WORDS,
    args: { due: 'date', dueTitle: 'date overdue', comments: 'count', checklist: 'done total', assignee: 'name', move: 'card' },
}

/** A board card's phrases as ICU messages in English, for the catalog. */
export const BOARD_CARD_MESSAGES: WordMessages<BoardCardWords> = {
    due: '{date, date, ::MMMd}',
    dueTitle: '{overdue, select, true {Overdue, was due {date, date, ::EEEEMMMMd}} other {Due {date, date, ::EEEEMMMMd}}}',
    comments: '{count, plural, one {# comment} other {# comments}}',
    checklist: '{done} of {total} checklist items done',
    assignee: 'Assigned to {name}',
    move: 'Move {card}',
}
