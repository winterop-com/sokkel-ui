/** The events as the views draw them, and every change a person makes to them, each through the backend. */
import type { CalendarEvent } from '@winterop-com/sokkel-ui/calendar/events'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { addDays, differenceInCalendarDays, format } from 'date-fns'

import { calendarOf, events, ME, occurrenceId, occurrences, type CalendarId, type EventRow, type Reply } from './sim/calendar'
import { dayKey, dayOf, momentOf, wallIn } from './sim/zones'

/** One occurrence as a view draws it: its times on the wall clock of the zone shown. */
export interface Shown extends CalendarEvent {
    row: EventRow
    /** Which of a series' occurrences it is: the day of its own start. */
    key: string
}

/** The occurrences of the rows on the calendars not hidden that touch the days from `from` to `to`, in `zone`. */
export function shownEvents(rows: readonly EventRow[], hidden: readonly CalendarId[], from: Date, to: Date, zone: string): Shown[] {
    const list: Shown[] = []
    for (const row of rows) {
        if (hidden.includes(row.calendar)) continue
        for (const occurrence of occurrences(row, from, addDays(to, 1))) {
            const mine = row.guests.find((guest) => guest.name === ME)?.reply
            const start = occurrence.start === undefined ? occurrence.firstDay : wallIn(occurrence.start, zone)
            const end = occurrence.end === undefined ? occurrence.lastDay : wallIn(occurrence.end, zone)
            if (start === undefined || end === undefined) continue
            if (end < from || start > addDays(to, 1)) continue
            list.push({
                id: occurrenceId(row, occurrence.key),
                title: row.title,
                start,
                end,
                allDay: row.allDay,
                color: calendarOf(row.calendar).color,
                detail: row.location,
                muted: mine === 'no',
                row,
                key: occurrence.key,
            })
        }
    }
    return list
}

/** Whether the signed-in person may change the event: only the one who made it may. */
export function mayChange(row: EventRow): boolean {
    return row.organizer === ME
}

const failed = (title: string) => (error: unknown) => {
    toast.add({ type: 'error', title, description: error instanceof Error ? error.message : String(error) })
}

/** What a series' change or delete reaches: the one occurrence, or every one. */
export type Scope = 'one' | 'all'

/** The row's own fields, for a copy of it under another id. */
function fieldsOf(row: EventRow): Omit<EventRow, 'id'> {
    const { id: _id, ...fields } = row
    return fields
}

/**
 * Moves or resizes an occurrence to start at `start` and end at `end` (wall dates in `zone`): the
 * event itself when it does not repeat; for a series, the occurrence alone, taken out of it as an
 * event of its own, or every occurrence by the same shift.
 */
export async function changeTimes(shown: Shown, start: Date, end: Date, zone: string, scope: Scope): Promise<void> {
    const { row } = shown
    const times = (from: Date, to: Date): Pick<EventRow, 'start' | 'end'> =>
        row.allDay
            ? { start: dayKey(from), end: dayKey(to) }
            : { start: momentOf(from, zone).toISOString(), end: momentOf(to, zone).toISOString() }
    try {
        if (row.repeat === 'none') {
            await events.update(row.id, times(start, end))
        } else if (scope === 'one') {
            await events.update(row.id, (current) => ({ skip: [...current.skip, shown.key] }))
            await events.create({ ...fieldsOf(row), ...times(start, end), repeat: 'none', until: undefined, skip: [] })
        } else if (row.allDay) {
            const shift = differenceInCalendarDays(start, shown.start)
            const length = differenceInCalendarDays(end, start)
            const first = addDays(dayOf(row.start) ?? shown.start, shift)
            await events.update(row.id, { start: dayKey(first), end: dayKey(addDays(first, length)) })
        } else {
            const shift = momentOf(start, zone).getTime() - momentOf(shown.start, zone).getTime()
            const length = momentOf(end, zone).getTime() - momentOf(start, zone).getTime()
            const first = new Date(new Date(row.start).getTime() + shift)
            await events.update(row.id, { start: first.toISOString(), end: new Date(first.getTime() + length).toISOString() })
        }
    } catch (error) {
        failed(`Could not move ${row.title}`)(error)
    }
}

/** Deletes an occurrence (from its series) or the whole event, and says so with a way to undo it. */
export async function deleteEvent(shown: Shown, scope: Scope): Promise<void> {
    const { row } = shown
    const whole = row.repeat === 'none' || scope === 'all'
    try {
        if (whole) await events.remove(row.id)
        else await events.update(row.id, (current) => ({ skip: [...current.skip, shown.key] }))
    } catch (error) {
        failed(`Could not delete ${row.title}`)(error)
        return
    }
    const undo = () => {
        const back = whole
            ? events.create(fieldsOf(row), row.id)
            : events.update(row.id, (current) => ({ skip: current.skip.filter((key) => key !== shown.key) }))
        back.then(() => toast.add({ type: 'success', title: `${row.title} is back` }), failed(`Could not bring ${row.title} back`))
    }
    toast.add({
        title: whole ? `Deleted ${row.title}` : `Deleted ${row.title} on ${format(shown.start, 'EEE d MMM')}`,
        description: whole && row.repeat !== 'none' ? 'Every time it repeats went with it.' : undefined,
        timeout: 8000,
        actionProps: { children: 'Undo', onClick: undo },
    })
}

/** Answers an invitation for the signed-in person. */
export function reply(row: EventRow, answer: Reply): void {
    void events
        .update(row.id, (current) => ({
            guests: current.guests.map((guest) => (guest.name === ME ? { name: guest.name, reply: answer } : guest)),
        }))
        .catch(failed('Could not send the reply'))
}

/** Saves a new event, or the changes to one; a guest newly invited is asked, and answers a few seconds later. */
export async function saveEvent(fields: Omit<EventRow, 'id'>, id: string | undefined): Promise<EventRow> {
    const asked = Date.now()
    if (id === undefined) {
        const made = await events.create({
            ...fields,
            guests: fields.guests.map((guest) => ({ name: guest.name, reply: 'waiting' as const, asked })),
        })
        return made
    }
    return events.update(id, (current) => ({
        ...fields,
        guests: fields.guests.map(
            (guest) => current.guests.find((before) => before.name === guest.name) ?? { name: guest.name, reply: 'waiting', asked },
        ),
    }))
}

/** The words for a reply, as the guest list says them. */
export const REPLY_WORDS: Record<Reply, string> = { yes: 'Going', maybe: 'Maybe', no: 'Not going', waiting: 'Not answered' }

/** How the guests have answered, as one line: "2 going, 1 maybe, 1 not answered". */
export function repliesLine(row: EventRow): string {
    const counts = (['yes', 'maybe', 'no', 'waiting'] as const)
        .map((reply) => [reply, row.guests.filter((guest) => guest.reply === reply).length] as const)
        .filter(([, count]) => count > 0)
    return counts.map(([reply, count]) => `${String(count)} ${REPLY_WORDS[reply].toLowerCase()}`).join(', ')
}
