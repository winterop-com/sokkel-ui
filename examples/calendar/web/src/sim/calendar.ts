/**
 * The calendar's simulated server: its calendars, its people, the events kept in the backend, the
 * clock that starts at the server's fixed today, the occurrences a repeating event makes, and the
 * invitees who answer an invitation a few seconds after it is sent.
 */
import type { KindColor } from '@winterop-com/sokkel-ui/lib/kind'
import { addDays, addMonths, addWeeks, differenceInCalendarDays } from 'date-fns'
import { collection } from 'tidevann-shared/backend'

import { dayKey, dayOf, HOME_ZONE, momentOf, wallIn } from './zones'

export type CalendarId = 'team' | 'oncall' | 'harbor' | 'juniper' | 'larkspur'

export interface CalendarInfo {
    id: CalendarId
    name: string
    color: KindColor
}

export const CALENDARS: readonly CalendarInfo[] = [
    { id: 'team', name: 'Team', color: 'green' },
    { id: 'oncall', name: 'On call', color: 'pink' },
    { id: 'harbor', name: 'harbor', color: 'blue' },
    { id: 'juniper', name: 'juniper', color: 'violet' },
    { id: 'larkspur', name: 'larkspur', color: 'teal' },
]

export function calendarOf(id: CalendarId): CalendarInfo {
    return CALENDARS.find((one) => one.id === id) ?? CALENDARS[0]
}

export type Person = 'ada' | 'grace' | 'linus' | 'margaret'

export const PEOPLE: readonly Person[] = ['ada', 'grace', 'linus', 'margaret']

/** Who is signed in. */
export const ME: Person = 'ada'

export type Reply = 'yes' | 'maybe' | 'no' | 'waiting'

export interface Guest {
    name: Person
    reply: Reply
    /** When the invitation went out, in ms; the guest answers a few seconds after. None for one that waits on. */
    asked?: number
}

export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'biweekly' | 'monthly'

export const REPEATS: readonly { value: Repeat; label: string }[] = [
    { value: 'none', label: 'Does not repeat' },
    { value: 'daily', label: 'Every day' },
    { value: 'weekdays', label: 'Every weekday' },
    { value: 'weekly', label: 'Every week' },
    { value: 'biweekly', label: 'Every two weeks' },
    { value: 'monthly', label: 'Every month' },
]

/**
 * An event as the server keeps it. A timed event's `start` and `end` are moments (ISO, in UTC) and
 * it repeats by the clock of `zone`; an all-day event's are days (`YYYY-MM-DD`), its end its last day.
 */
export interface EventRow {
    id: string
    title: string
    calendar: CalendarId
    allDay: boolean
    start: string
    end: string
    zone: string
    location?: string
    notes?: string
    organizer: Person
    guests: Guest[]
    repeat: Repeat
    /** The last day a repeating event happens on, `YYYY-MM-DD`; none for one that goes on. */
    until?: string
    /** The days (`YYYY-MM-DD`, of their own start) of the occurrences taken out of a series. */
    skip: string[]
}

/** The server's today: Thursday 3 December 2026, 09:30 in Oslo. Everything seeded is placed from it. */
export const TODAY = momentOf(new Date(2026, 11, 3, 9, 30), HOME_ZONE)

const started = Date.now()

/** The server's clock: its today, moved on by the time the page has been open. */
export function serverNow(): Date {
    return new Date(TODAY.getTime() + (Date.now() - started))
}

/** The day `offset` days from today, as `YYYY-MM-DD`. */
function dayFrom(offset: number): string {
    return dayKey(addDays(wallIn(TODAY, HOME_ZONE), offset))
}

/** The moment `offset` days from today at `time` (`HH:mm`) in Oslo, as ISO. */
function at(offset: number, time: string): string {
    const day = addDays(wallIn(TODAY, HOME_ZONE), offset)
    const [hour, minute] = time.split(':').map(Number)
    day.setHours(hour ?? 0, minute ?? 0, 0, 0)
    return momentOf(day, HOME_ZONE).toISOString()
}

function guests(...list: [Person, Reply][]): Guest[] {
    return list.map(([name, reply]) => ({ name, reply }))
}

type Seed = Omit<EventRow, 'zone' | 'skip' | 'repeat' | 'allDay' | 'guests'> &
    Partial<Pick<EventRow, 'repeat' | 'allDay' | 'guests' | 'skip'>>

function seed(rows: readonly Seed[]): EventRow[] {
    return rows.map((row) => ({ allDay: false, repeat: 'none', guests: [], skip: [], zone: HOME_ZONE, ...row }))
}

/** The calendar as the demo starts, placed around the server's today (a Thursday). */
function seedEvents(): EventRow[] {
    return seed([
        {
            id: 'standup',
            title: 'Standup',
            calendar: 'team',
            start: at(-24, '09:15'),
            end: at(-24, '09:30'),
            repeat: 'weekdays',
            organizer: 'grace',
            guests: guests(['ada', 'yes'], ['linus', 'yes'], ['margaret', 'yes']),
            location: 'Video call',
            skip: [dayFrom(1)],
        },
        {
            id: 'planning',
            title: 'Planning',
            calendar: 'team',
            start: at(-31, '10:00'),
            end: at(-31, '11:00'),
            repeat: 'weekly',
            organizer: 'ada',
            guests: guests(['grace', 'yes'], ['linus', 'yes'], ['margaret', 'maybe']),
            location: 'Room Fjord',
            notes: 'What goes into Ready this week, and who takes it.',
        },
        {
            id: 'retro',
            title: 'Retro',
            calendar: 'team',
            start: at(-20, '14:00'),
            end: at(-20, '15:00'),
            repeat: 'biweekly',
            organizer: 'margaret',
            guests: guests(['ada', 'yes'], ['grace', 'yes'], ['linus', 'no']),
            location: 'Room Fjord',
        },
        {
            id: 'one-on-one',
            title: '1:1 ada and grace',
            calendar: 'team',
            start: at(-29, '13:00'),
            end: at(-29, '13:30'),
            repeat: 'weekly',
            organizer: 'grace',
            guests: guests(['ada', 'yes']),
            location: 'Video call',
        },
        {
            id: 'juniper-sync',
            title: 'juniper sync',
            calendar: 'juniper',
            start: at(-14, '14:00'),
            end: at(-14, '14:45'),
            repeat: 'weekly',
            until: dayFrom(42),
            organizer: 'ada',
            guests: guests(['linus', 'yes'], ['grace', 'no']),
            location: 'Video call',
            notes: 'Where the import-orders work stands, and what blocks it.',
        },
        {
            id: 'month-review',
            title: 'Monthly review',
            calendar: 'team',
            start: at(-30, '15:00'),
            end: at(-30, '16:00'),
            repeat: 'monthly',
            organizer: 'ada',
            guests: guests(['grace', 'yes'], ['linus', 'maybe'], ['margaret', 'yes']),
            location: 'Room Fjord',
        },
        {
            id: 'oncall-grace',
            title: 'On call: grace',
            calendar: 'oncall',
            allDay: true,
            start: dayFrom(-10),
            end: dayFrom(-4),
            organizer: 'grace',
        },
        {
            id: 'oncall-linus',
            title: 'On call: linus',
            calendar: 'oncall',
            allDay: true,
            start: dayFrom(-3),
            end: dayFrom(3),
            organizer: 'linus',
        },
        {
            id: 'oncall-margaret',
            title: 'On call: margaret',
            calendar: 'oncall',
            allDay: true,
            start: dayFrom(4),
            end: dayFrom(10),
            organizer: 'margaret',
        },
        {
            id: 'oncall-ada',
            title: 'On call: ada',
            calendar: 'oncall',
            allDay: true,
            start: dayFrom(11),
            end: dayFrom(17),
            organizer: 'ada',
        },
        {
            id: 'incident-review',
            title: 'Incident review: nightly-export',
            calendar: 'oncall',
            start: at(-1, '13:00'),
            end: at(-1, '14:30'),
            organizer: 'linus',
            guests: guests(['ada', 'yes'], ['grace', 'yes']),
            location: 'Video call',
            notes: 'Two failed nights in a row on an empty orders feed. What the alert should have said.',
        },
        {
            id: 'harbor-design',
            title: 'Design review: harbor',
            calendar: 'harbor',
            start: at(0, '11:00'),
            end: at(0, '12:00'),
            organizer: 'margaret',
            guests: guests(['ada', 'waiting'], ['grace', 'yes'], ['linus', 'maybe']),
            location: 'Room Fjord',
            notes: 'The dark palette for the run graph, and the empty states.',
        },
        {
            id: 'harbor-release',
            title: 'Release harbor 1.4',
            calendar: 'harbor',
            start: at(-2, '15:00'),
            end: at(-2, '15:45'),
            organizer: 'linus',
            guests: guests(['ada', 'yes'], ['margaret', 'yes']),
            location: 'api.example.org',
        },
        {
            id: 'harbor-freeze',
            title: 'harbor change freeze',
            calendar: 'harbor',
            allDay: true,
            start: dayFrom(1),
            end: dayFrom(1),
            organizer: 'linus',
        },
        {
            id: 'harbor-release-2',
            title: 'Release harbor 1.5',
            calendar: 'harbor',
            start: at(6, '11:00'),
            end: at(6, '11:30'),
            organizer: 'ada',
            guests: guests(['linus', 'yes'], ['margaret', 'waiting']),
            location: 'api.example.org',
        },
        {
            id: 'larkspur-plan',
            title: 'larkspur planning',
            calendar: 'larkspur',
            start: at(0, '13:00'),
            end: at(0, '14:00'),
            organizer: 'ada',
            guests: guests(['grace', 'yes'], ['margaret', 'yes']),
            location: 'Room Skog',
        },
        {
            id: 'larkspur-pairing',
            title: 'Pairing: send-digest',
            calendar: 'larkspur',
            start: at(0, '13:30'),
            end: at(0, '15:00'),
            organizer: 'linus',
            guests: guests(['ada', 'maybe']),
        },
        {
            id: 'larkspur-workshop',
            title: 'larkspur workshop',
            calendar: 'larkspur',
            start: at(5, '09:00'),
            end: at(5, '16:00'),
            organizer: 'grace',
            guests: guests(['ada', 'waiting'], ['linus', 'yes'], ['margaret', 'yes']),
            location: 'Bergen',
            notes: 'A day on the sync-inventory rewrite. Bring the numbers from the last three runs.',
        },
        {
            id: 'juniper-launch',
            title: 'juniper launch',
            calendar: 'juniper',
            allDay: true,
            start: dayFrom(13),
            end: dayFrom(13),
            organizer: 'linus',
        },
        {
            id: 'focus',
            title: 'Focus: export formats',
            calendar: 'team',
            start: at(1, '09:30'),
            end: at(1, '12:00'),
            organizer: 'ada',
        },
        {
            id: 'team-day',
            title: 'Team day',
            calendar: 'team',
            start: at(14, '09:00'),
            end: at(14, '16:00'),
            organizer: 'margaret',
            guests: guests(['ada', 'yes'], ['grace', 'yes'], ['linus', 'waiting']),
            location: 'Oslo',
        },
        {
            id: 'ada-away',
            title: 'ada away',
            calendar: 'team',
            allDay: true,
            start: dayFrom(18),
            end: dayFrom(28),
            organizer: 'ada',
        },
        {
            id: 'grace-away',
            title: 'grace away',
            calendar: 'team',
            allDay: true,
            start: dayFrom(-2),
            end: dayFrom(-2),
            organizer: 'grace',
        },
    ])
}

export const events = collection<EventRow>('events', seedEvents)

/** One time a row happens: its own start and end as moments (a day's midnight in the home zone for an all-day one) and its day. */
export interface Occurrence {
    row: EventRow
    /** The day of its own start, `YYYY-MM-DD`: which of a series' occurrences it is. */
    key: string
    /** A timed occurrence's moments; undefined for an all-day one. */
    start?: Date
    end?: Date
    /** An all-day occurrence's first and last days. */
    firstDay?: Date
    lastDay?: Date
}

/** The wall date `steps` repeats after `base`, by the row's rule. */
function stepped(base: Date, repeat: Repeat, steps: number): Date {
    if (repeat === 'daily' || repeat === 'weekdays') return addDays(base, steps)
    if (repeat === 'weekly') return addWeeks(base, steps)
    if (repeat === 'biweekly') return addWeeks(base, steps * 2)
    if (repeat === 'monthly') return addMonths(base, steps)
    return base
}

/**
 * The times `row` happens that touch the days from `from` to `to` (wall dates, at their midnights,
 * of the home zone's calendar for all-day ones and of the moments for timed ones): one for an
 * event that does not repeat, each of a series' occurrences otherwise, less those taken out.
 */
export function occurrences(row: EventRow, from: Date, to: Date): Occurrence[] {
    const found: Occurrence[] = []
    const until = row.until === undefined ? undefined : dayOf(row.until)
    if (row.allDay) {
        const first = dayOf(row.start)
        const last = dayOf(row.end)
        if (first === undefined || last === undefined) return found
        const span = differenceInCalendarDays(last, first)
        for (let step = 0; step < 2000; step += 1) {
            const day = stepped(first, row.repeat, step)
            if (day > to || (until !== undefined && day > until)) break
            const end = addDays(day, span)
            const key = dayKey(day)
            const weekend = day.getDay() === 0 || day.getDay() === 6
            if (end >= from && !row.skip.includes(key) && !(row.repeat === 'weekdays' && weekend)) {
                found.push({ row, key, firstDay: day, lastDay: end })
            }
            if (row.repeat === 'none') break
        }
        return found
    }
    const start = new Date(row.start)
    const length = new Date(row.end).getTime() - start.getTime()
    const base = wallIn(start, row.zone)
    for (let step = 0; step < 2000; step += 1) {
        const wall = stepped(base, row.repeat, step)
        const moment = momentOf(wall, row.zone)
        const day = new Date(wall.getFullYear(), wall.getMonth(), wall.getDate())
        if (moment.getTime() > to.getTime() + 2 * 86_400_000 || (until !== undefined && day > until)) break
        const end = new Date(moment.getTime() + length)
        const key = dayKey(wall)
        const weekend = wall.getDay() === 0 || wall.getDay() === 6
        if (end.getTime() >= from.getTime() - 2 * 86_400_000 && !row.skip.includes(key) && !(row.repeat === 'weekdays' && weekend)) {
            found.push({ row, key, start: moment, end })
        }
        if (row.repeat === 'none') break
    }
    return found
}

/** The id an occurrence is shown under: the row's, with the day of a series' occurrence after it. */
export function occurrenceId(row: EventRow, key: string): string {
    return row.repeat === 'none' ? row.id : `${row.id}~${key}`
}

/** The row's id and the occurrence's day from an id `occurrenceId` made. */
export function splitId(id: string): { row: string; key?: string } {
    const [row, key] = id.split('~')
    return { row: row ?? id, key }
}

/** What a guest answers an invitation: the same every time for the same event and guest. */
function answerOf(row: EventRow, name: Person): Reply {
    let hash = 0
    for (const char of `${row.id}:${name}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
    const replies: Reply[] = ['yes', 'yes', 'yes', 'maybe', 'no']
    return replies[hash % replies.length] ?? 'yes'
}

/** How long a guest takes to answer, in ms. */
const ANSWER_AFTER = 4000

/**
 * The invitees who answer: each guest asked since the page opened answers once `ANSWER_AFTER` has
 * passed, and `onAnswer` hears it. Returns the call that stops them.
 */
export function startAnswering(onAnswer: (row: EventRow, guest: Guest) => void): () => void {
    const timer = window.setInterval(() => {
        void events.list().then((rows) => {
            const now = Date.now()
            for (const row of rows) {
                const due = row.guests.filter(
                    (guest) => guest.reply === 'waiting' && guest.asked !== undefined && now - guest.asked >= ANSWER_AFTER,
                )
                if (due.length === 0) continue
                void events
                    .update(row.id, (current) => ({
                        guests: current.guests.map((guest) =>
                            due.some((one) => one.name === guest.name) && guest.reply === 'waiting'
                                ? { name: guest.name, reply: answerOf(current, guest.name) }
                                : guest,
                        ),
                    }))
                    .then((updated) => {
                        for (const guest of updated.guests) if (due.some((one) => one.name === guest.name)) onAnswer(updated, guest)
                    })
            }
        })
    }, 1000)
    return () => window.clearInterval(timer)
}
