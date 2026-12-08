import { writeDay } from '../../lib/dates'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { AgendaWords } from './Agenda'

export const AGENDA_WORDS: AgendaWords = {
    day: (date) => writeDay(date, { weekday: 'long', month: 'long', day: 'numeric' }),
    today: 'Today',
    tomorrow: 'Tomorrow',
    empty: 'Nothing scheduled',
}

/** Where a catalog holds an agenda's words, and the arguments its phrases name. */
export const AGENDA_PART: WordsPart<AgendaWords> = { id: 'agenda', words: AGENDA_WORDS, args: { day: 'date' } }

/** An agenda's phrases as ICU messages in English, for the catalog. */
export const AGENDA_MESSAGES: WordMessages<AgendaWords> = { day: '{date, date, ::EEEEMMMMd}' }
