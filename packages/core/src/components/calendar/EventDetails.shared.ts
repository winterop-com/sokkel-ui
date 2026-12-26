import type { CalendarEvent } from './events'
import { isSameDay } from 'date-fns'
import { writeDay } from '../../lib/dates'
import { writeCount } from '../../lib/numbers'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { EventSpan, EventDetailsWords } from './EventDetails'

/** The span of an event, for `words.when`. */
export function eventSpan(event: CalendarEvent): EventSpan {
    if (event.allDay !== true) return 'time'
    return isSameDay(event.start, event.end) ? 'day' : 'days'
}

const DAY: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }

const CLOCK: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }

/** `Thursday, November 5, 13:00 - 14:00`, a whole day, or the days an all-day event covers. */
function when(start: Date, end: Date, span: EventSpan): string {
    if (span === 'day') return writeDay(start, DAY)
    if (span === 'days') return `${writeDay(start, DAY)} to ${writeDay(end, DAY)}`
    return `${writeDay(start, DAY)}, ${writeDay(start, CLOCK)} - ${writeDay(end, CLOCK)}`
}

export const EVENT_DETAILS_WORDS: EventDetailsWords = {
    when,
    more: (count) => `+${writeCount(count)}`,
    people: 'People',
    location: 'Location',
    accepted: 'Going',
    declined: 'Not going',
    tentative: 'Maybe',
    none: 'Not answered',
    organizer: 'Organizer',
    acceptedCount: (count) => `${writeCount(count)} going`,
    declinedCount: (count) => `${writeCount(count)} not going`,
    tentativeCount: (count) => `${writeCount(count)} maybe`,
    noneCount: (count) => `${writeCount(count)} not answered`,
    reply: 'Going?',
    yes: 'Yes',
    maybe: 'Maybe',
    no: 'No',
}

/** Where a catalog holds an event's details's words, and the arguments its phrases name. */
export const EVENT_DETAILS_PART: WordsPart<EventDetailsWords> = {
    id: 'eventDetails',
    words: EVENT_DETAILS_WORDS,
    args: {
        when: 'start end span',
        more: 'count',
        acceptedCount: 'count',
        declinedCount: 'count',
        tentativeCount: 'count',
        noneCount: 'count',
    },
}

/** An event's details's phrases as ICU messages in English, for the catalog. */
export const EVENT_DETAILS_MESSAGES: WordMessages<EventDetailsWords> = {
    when: '{span, select, day {{start, date, ::EEEEMMMMd}} days {{start, date, ::EEEEMMMMd} to {end, date, ::EEEEMMMMd}} other {{start, date, ::EEEEMMMMd}, {start, time, ::HHmm} - {end, time, ::HHmm}}}',
    more: '+{count}',
    acceptedCount: '{count} going',
    declinedCount: '{count} not going',
    tentativeCount: '{count} maybe',
    noneCount: '{count} not answered',
}
