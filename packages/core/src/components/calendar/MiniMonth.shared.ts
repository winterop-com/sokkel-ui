import { writeDay } from '../../lib/dates'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { MiniMonthWords } from './MiniMonth'

export const MINI_MONTH_WORDS: MiniMonthWords = {
    previous: 'Previous month',
    next: 'Next month',
    title: (month) => writeDay(month, { month: 'long', year: 'numeric' }),
    weekday: (date) => writeDay(date, { weekday: 'narrow' }),
    dayNumber: (date) => writeDay(date, { day: 'numeric' }),
    day: (date) => writeDay(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
}

/** Where a catalog holds a small month's words, and the arguments its phrases name. */
export const MINI_MONTH_PART: WordsPart<MiniMonthWords> = {
    id: 'miniMonth',
    words: MINI_MONTH_WORDS,
    args: { title: 'month', weekday: 'date', dayNumber: 'date', day: 'date' },
}

/** A small month's phrases as ICU messages in English, for the catalog. */
export const MINI_MONTH_MESSAGES: WordMessages<MiniMonthWords> = {
    title: '{month, date, ::MMMMyyyy}',
    weekday: '{date, date, ::EEEEE}',
    dayNumber: '{date, date, ::d}',
    day: '{date, date, ::EEEEMMMMdyyyy}',
}
