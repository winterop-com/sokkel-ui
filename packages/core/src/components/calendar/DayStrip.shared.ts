import { writeDay } from '../../lib/dates'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { DayStripWords } from './DayStrip'

export const DAY_STRIP_WORDS: DayStripWords = {
    weekday: (date) => writeDay(date, { weekday: 'narrow' }),
    dayNumber: (date) => writeDay(date, { day: 'numeric' }),
    day: (date) => writeDay(date, { weekday: 'long', month: 'long', day: 'numeric' }),
}

/** Where a catalog holds a day strip's words, and the arguments its phrases name. */
export const DAY_STRIP_PART: WordsPart<DayStripWords> = {
    id: 'dayStrip',
    words: DAY_STRIP_WORDS,
    args: { weekday: 'date', dayNumber: 'date', day: 'date' },
}

/** A day strip's phrases as ICU messages in English, for the catalog. */
export const DAY_STRIP_MESSAGES: WordMessages<DayStripWords> = {
    weekday: '{date, date, ::EEEEE}',
    dayNumber: '{date, date, ::d}',
    day: '{date, date, ::EEEEMMMMd}',
}
