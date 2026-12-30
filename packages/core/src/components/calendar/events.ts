import { addDays, differenceInCalendarDays, endOfDay, isBefore, max, min, startOfDay } from 'date-fns'

import type { KindColor } from '../../lib/kind'
import { type WordMessages, type WordsPart } from '../../lib/words'
import { writeDay } from '../../lib/dates'
import { writeCount } from '../../lib/numbers'

/**
 * One item on a calendar: the run of a job, a meeting, a day away. A timed event goes from `start`
 * to `end`. An all-day event covers the days from `start` to `end`, and includes both.
 */
export interface CalendarEvent {
    id: string
    title: string
    start: Date
    end: Date
    allDay?: boolean
    /** The color of the event's calendar. */
    color?: KindColor
    /** A short line below the title: a host, a room. */
    detail?: string
    /** Shows the event faded, for an event that was cancelled or skipped. */
    muted?: boolean
}

/**
 * A length of empty time that the user presses or drags on a calendar, for a new event. A timed slot
 * has a start and an end. An all-day slot has its first and last day, at their midnights.
 */
export interface CalendarSlot {
    start: Date
    end: Date
    allDay: boolean
}

/** The working day. A week grid shades the hours outside it. */
export interface WorkingHours {
    /** The hour when the working day starts, such as 8, or 8.5 for half past eight. */
    start: number
    /** The hour when the working day ends. */
    end: number
    /** The working weekdays, with 0 for Sunday. The default is Monday to Friday. */
    days?: readonly number[]
}

const WORKDAYS: readonly number[] = [1, 2, 3, 4, 5]

/** The parts of a day outside the working hours, as hours from its midnight. This is the full day when it is not a working day. */
export function offHours(day: Date, working: WorkingHours): [number, number][] {
    if (!(working.days ?? WORKDAYS).includes(day.getDay())) return [[0, 24]]
    const start = Math.min(Math.max(working.start, 0), 24)
    const end = Math.min(Math.max(working.end, start), 24)
    return (
        [
            [0, start],
            [end, 24],
        ] as [number, number][]
    ).filter(([from, to]) => to > from)
}

/**
 * The time range of a drag from minute `anchor` to minute `at`, snapped to `step`. It goes from the
 * anchor down to the pointer. When the pointer is above the anchor, it goes from the pointer to the
 * end of the anchor's step.
 */
export function stretchOf(anchor: number, at: number, step: number): { from: number; to: number } {
    const day = 24 * 60
    const start = Math.min(Math.max(Math.floor(anchor / step) * step, 0), day - step)
    const end = Math.min(Math.max(Math.round(at / step) * step, 0), day)
    return end > start ? { from: start, to: end } : { from: Math.min(end, start), to: start + step }
}

/** The wall date of a day at `minute` from its midnight. After the end of the day, it is the date of the next day. */
export function atMinute(day: Date, minute: number): Date {
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute)
}

/** A timed event in the column of a day: its share of the width, and its place. */
export interface PlacedEvent<E extends CalendarEvent = CalendarEvent> {
    event: E
    /** Minutes from the midnight of the day to the start and end of the event, clipped to the day. */
    from: number
    to: number
    /** The column of the event, counted from 0, and the number of columns in its cluster. */
    column: number
    columns: number
}

/** Whether a timed event has a part in the day. One that takes no time is in the day in which it starts, also at midnight. */
const touches = (event: CalendarEvent, dayStart: Date, dayEnd: Date): boolean =>
    isBefore(event.start, dayEnd) && (event.end > dayStart || event.start >= dayStart)

/**
 * The timed events that touch `day`, with places that divide the width where they overlap. Events
 * that overlap, directly or through others, form a cluster. Each event takes the first column that
 * is free at its start, and all the events of a cluster have the same column count. An event shorter
 * than `minMinutes` gets a place as if it had that length, because the grid draws it that tall.
 */
export function layoutDay<E extends CalendarEvent>(events: readonly E[], day: Date, minMinutes = 30): PlacedEvent<E>[] {
    const dayStart = startOfDay(day)
    const dayEnd = endOfDay(day)
    const touching = events
        .filter((event) => event.allDay !== true && touches(event, dayStart, dayEnd))
        .map((event) => {
            const from = gridMinute(max([event.start, dayStart]))
            const to = event.end > dayEnd ? 24 * 60 : gridMinute(min([event.end, dayEnd]))
            return { event, from, to, shown: Math.min(24 * 60, Math.max(to, from + minMinutes)), column: 0, columns: 1 }
        })
        .sort((a, b) => a.from - b.from || b.to - a.to)

    const placed: PlacedEvent<E>[] = []
    let cluster: typeof touching = []
    let ends: number[] = []
    let clusterEnd = -1
    const close = () => {
        for (const item of cluster) item.columns = ends.length
        cluster = []
        ends = []
    }
    for (const item of touching) {
        if (item.from >= clusterEnd) close()
        let column = ends.findIndex((end) => end <= item.from)
        if (column === -1) {
            column = ends.length
            ends.push(item.shown)
        } else {
            ends[column] = item.shown
        }
        item.column = column
        cluster.push(item)
        clusterEnd = Math.max(clusterEnd, item.shown)
    }
    close()
    for (const { event, from, to, column, columns } of touching) placed.push({ event, from, to, column, columns })
    return placed
}

/**
 * The minute of its day for a time on the wall clock. The grid of a day draws the time at this
 * minute. Thus 10:00 is minute 600 also on a day when the clocks change, although more or fewer real
 * minutes passed since midnight.
 */
export function gridMinute(date: Date): number {
    return Math.round(date.getHours() * 60 + date.getMinutes() + (date.getSeconds() + date.getMilliseconds() / 1000) / 60)
}

/** An all-day event on a strip of days: the index of its first day, its number of days, and its row. */
export interface PlacedSpan<E extends CalendarEvent = CalendarEvent> {
    event: E
    start: number
    span: number
    row: number
}

/**
 * The all-day events that touch `days`, each clipped to them. Each event takes the first row where
 * it fits, with the longer events first. Thus the strip is as short as possible.
 */
export function layoutSpans<E extends CalendarEvent>(events: readonly E[], days: readonly Date[]): PlacedSpan<E>[] {
    if (days.length === 0) return []
    const first = startOfDay(days[0])
    const last = days.length - 1
    const spans = events
        .filter((event) => event.allDay === true)
        .map((event) => {
            const start = Math.max(0, differenceInCalendarDays(event.start, first))
            const end = Math.min(last, differenceInCalendarDays(event.end, first))
            return { event, start, span: end - start + 1, row: 0 }
        })
        .filter((item) => item.span > 0 && item.start <= last)
        .sort((a, b) => a.start - b.start || b.span - a.span)
    const rows: number[] = []
    for (const item of spans) {
        let row = rows.findIndex((free) => free <= item.start)
        if (row === -1) {
            row = rows.length
            rows.push(0)
        }
        rows[row] = item.start + item.span
        item.row = row
    }
    return spans
}

/** The events on one day: all-day events first, then the others by start time. */
export function eventsOn<E extends CalendarEvent>(events: readonly E[], day: Date): E[] {
    const dayStart = startOfDay(day)
    const dayEnd = endOfDay(day)
    return events
        .filter((event) =>
            event.allDay === true
                ? startOfDay(event.start) <= dayStart && startOfDay(event.end) >= dayStart
                : touches(event, dayStart, dayEnd),
        )
        .sort((a, b) => Number(b.allDay === true) - Number(a.allDay === true) || a.start.getTime() - b.start.getTime())
}

/** The days of the week that contains `day`. */
export function weekOf(day: Date, weekStartsOn: 0 | 1 = 1): Date[] {
    const start = startOfDay(addDays(day, -((day.getDay() - weekStartsOn + 7) % 7)))
    return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

/** The words that all the calendar views share, with English defaults. */
export interface CalendarWords {
    allDay: string
    /** A time of day, such as `09:30`. */
    time: (date: Date) => string
    /** An hour in the gutter of the grid, from a time on that hour, such as `09:00`. */
    hour: (date: Date) => string
    /** The short name of a weekday. */
    weekday: (date: Date) => string
    /** The number of a day in its month. */
    dayNumber: (date: Date) => string
    /** The line below the events of a full day, for those that do not fit. */
    more: (count: number) => string
    now: string
    empty: string
    /** The announcement after a move or resize of an event from the keyboard: its new time. */
    changed: (title: string, start: Date, end: Date, allDay: boolean) => string
    /** The text that names the keys of an event that the user can change. */
    changeKeys: string
}

/** A time on the 24-hour clock, as `{date, time, ::HHmm}` writes it: `09:30`. */
const CLOCK: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
/** A day in short, as `{date, date, ::EEEMMMd}` writes it: `Tue, Nov 17`. */
const SHORT_DAY: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }

export const CALENDAR_WORDS: CalendarWords = {
    allDay: 'All day',
    time: (date) => writeDay(date, CLOCK),
    hour: (date) => writeDay(date, CLOCK),
    weekday: (date) => writeDay(date, { weekday: 'short' }),
    dayNumber: (date) => writeDay(date, { day: 'numeric' }),
    more: (count) => `+${writeCount(count)} more`,
    now: 'Now',
    empty: 'Nothing scheduled',
    changed: (title, start, end, allDay) =>
        allDay
            ? `${title}: ${writeDay(start, SHORT_DAY)} to ${writeDay(end, SHORT_DAY)}`
            : `${title}: ${writeDay(start, SHORT_DAY)}, ${writeDay(start, CLOCK)} to ${writeDay(end, CLOCK)}`,
    changeKeys: 'Alt and the arrow keys move it. With Shift, they move its end.',
}

/** Where a catalog holds a calendar's words, and the arguments its phrases name. */
export const CALENDAR_PART: WordsPart<CalendarWords> = {
    id: 'calendar',
    words: CALENDAR_WORDS,
    args: { time: 'date', hour: 'date', weekday: 'date', dayNumber: 'date', more: 'count', changed: 'title start end allDay' },
}

/** A calendar's phrases as ICU messages in English, for the catalog. */
export const CALENDAR_MESSAGES: WordMessages<CalendarWords> = {
    time: '{date, time, ::HHmm}',
    hour: '{date, time, ::HHmm}',
    weekday: '{date, date, ::EEE}',
    dayNumber: '{date, date, ::d}',
    more: '+{count} more',
    changed:
        '{allDay, select, true {{title}: {start, date, ::EEEMMMd} to {end, date, ::EEEMMMd}} other {{title}: {start, date, ::EEEMMMd}, {start, time, ::HHmm} to {end, time, ::HHmm}}}',
}
