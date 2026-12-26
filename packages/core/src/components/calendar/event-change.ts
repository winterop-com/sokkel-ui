import { addDays, addMinutes, differenceInCalendarDays, differenceInMinutes } from 'date-fns'

import type { CalendarEvent } from './events'

/** The move or resize of an event: the original event, and its new start and end. */
export interface CalendarEventChange<E extends CalendarEvent = CalendarEvent> {
    event: E
    start: Date
    end: Date
}

/** The default step, in minutes, for the move and resize of an event: a quarter of an hour. */
export const SNAP_MINUTES = 15

/** Minutes rounded to the nearest step. */
export function snapTo(minutes: number, step: number): number {
    return Math.round(minutes / step) * step
}

/** The event after a move by whole days and minutes, with the same length. */
export function movedBy<E extends CalendarEvent>(event: E, days: number, minutes = 0): CalendarEventChange<E> {
    return { event, start: addMinutes(addDays(event.start, days), minutes), end: addMinutes(addDays(event.end, days), minutes) }
}

/**
 * The event after a move to `day` at grid minute `minute`, with the same length. The minute is that
 * of the wall clock, so 600 is 10:00 also on a day when the clocks change.
 */
export function movedTo<E extends CalendarEvent>(event: E, day: Date, minute: number): CalendarEventChange<E> {
    const start = new Date(day)
    start.setHours(0, minute, 0, 0)
    return { event, start, end: addMinutes(start, differenceInMinutes(event.end, event.start)) }
}

/**
 * The event after a move of its end by minutes or whole days. The end never moves to or before the
 * start. A timed event keeps at least `least` minutes. The end of an all-day event is its last day,
 * so that event keeps at least its first day.
 */
export function resizedBy<E extends CalendarEvent>(event: E, days: number, minutes = 0, least = SNAP_MINUTES): CalendarEventChange<E> {
    const end = addMinutes(addDays(event.end, days), minutes)
    if (event.allDay === true) return { event, start: event.start, end: differenceInCalendarDays(end, event.start) < 0 ? event.start : end }
    return { event, start: event.start, end: differenceInMinutes(end, event.start) < least ? addMinutes(event.start, least) : end }
}

/** The place of a day column on the screen, from left to right. */
export interface DayColumn {
    left: number
    right: number
    top: number
}

/**
 * Where a timed event at `point` lands in the hours of the week: a day and a minute. The day is the
 * column under the pointer. The minute is where the top of the event is, because the pointer holds
 * the event `grab` minutes below its top. The minute snaps to `step` and stays inside the day. The
 * result is null when the pointer is outside all the columns.
 */
export function landingAt(
    point: { x: number; y: number },
    columns: readonly DayColumn[],
    hourHeight: number,
    grab: number,
    step: number,
): { day: number; minute: number } | null {
    const day = columns.findIndex((column) => point.x >= column.left && point.x < column.right)
    if (day === -1) return null
    const minute = snapTo(((point.y - columns[day].top) / hourHeight) * 60 - grab, step)
    return { day, minute: Math.min(Math.max(minute, 0), 24 * 60 - step) }
}

/** The change that an arrow key with Alt makes to an event, or undefined for another key. With Shift, the key resizes the event. */
export function keyChange<E extends CalendarEvent>(
    event: E,
    key: string,
    shift: boolean,
    view: 'week' | 'month',
    step: number,
): { change: CalendarEventChange<E>; resize: boolean } | undefined {
    const down = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0
    const right = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0
    if (down === 0 && right === 0) return undefined
    if (view === 'week') {
        const timed = event.allDay !== true
        if (shift) {
            if (timed && down !== 0) return { change: resizedBy(event, 0, down * step, step), resize: true }
            if (!timed && right !== 0) return { change: resizedBy(event, right), resize: true }
            return undefined
        }
        if (down !== 0) return timed ? { change: movedBy(event, 0, down * step), resize: false } : undefined
        return { change: movedBy(event, right), resize: false }
    }
    if (shift) return right === 0 ? undefined : { change: resizedBy(event, right, 0, step), resize: true }
    return { change: movedBy(event, right + down * 7), resize: false }
}
