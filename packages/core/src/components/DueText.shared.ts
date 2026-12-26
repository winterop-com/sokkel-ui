import { writeDay } from '../lib/dates'
import type { WordsPart, WordMessages } from '../lib/words'
import { differenceInCalendarDays } from 'date-fns'
import type { DueTextWords, DueState } from './DueText'

export const DUE_TEXT_WORDS: DueTextWords = {
    date: (date) => writeDay(date, { month: 'short', day: 'numeric' }),
    title: (date, state) =>
        `${state === 'overdue' ? 'Overdue, was due' : 'Due'} ${writeDay(date, { weekday: 'long', month: 'long', day: 'numeric' })}`,
    none: 'None',
    expiryDate: (date) => writeDay(date, { year: 'numeric', month: 'short', day: 'numeric' }),
    expiryTitle: (date, state) =>
        `${state === 'overdue' ? 'Expired' : 'Expires'} ${writeDay(date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`,
}

/** Where a catalog holds a due date's words, and the arguments its phrases name. */
export const DUE_TEXT_PART: WordsPart<DueTextWords> = {
    id: 'dueText',
    words: DUE_TEXT_WORDS,
    args: { date: 'date now', title: 'date state', expiryDate: 'date now', expiryTitle: 'date state' },
}

/** A due date's phrases as ICU messages in English, for the catalog. */
export const DUE_TEXT_MESSAGES: WordMessages<DueTextWords> = {
    date: '{date, date, ::MMMd}',
    title: '{state, select, overdue {Overdue, was due {date, date, ::EEEEMMMMd}} other {Due {date, date, ::EEEEMMMMd}}}',
    expiryDate: '{date, date, ::MMMdyyyy}',
    expiryTitle: '{state, select, overdue {Expired {date, date, ::EEEEMMMMdyyyy}} other {Expires {date, date, ::EEEEMMMMdyyyy}}}',
}

/** Where `date` is compared with `now`. A date before today is overdue. A date from today up to `nearDays` ahead is near. */
export function dueState(date: Date, now: Date, nearDays = 0): DueState {
    const days = differenceInCalendarDays(date, now)
    if (days < 0) return 'overdue'
    return days <= nearDays ? 'near' : 'later'
}
