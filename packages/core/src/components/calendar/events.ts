import { addDays, differenceInCalendarDays, endOfDay, isBefore, max, min, startOfDay } from 'date-fns'

import type { KindColor } from '../../lib/kind'
import { type WordMessages, type WordsPart } from '../../lib/words'
import { writeDay } from '../../lib/dates'
import { writeCount } from '../../lib/numbers'

/**
 * One thing on a calendar: a job's run, a meeting, a day away. A timed event runs from `start`
 * to `end`; an all-day event covers the days from `start` to `end`, both included.
 */
export interface CalendarEvent {
    id: string
    title: string
    start: Date
    end: Date
    allDay?: boolean
    /** The color of the calendar it belongs to. */
    color?: KindColor
    /** A short line under the title: a host, a room. */
    detail?: string
    /** Drawn faded, as an event that was cancelled or skipped. */
    muted?: boolean
}

/**
 * A stretch of empty time pressed or dragged on a calendar, for a new event: a timed one's start and
 * end, or an all-day one's first and last day at their midnights.
 */
export interface CalendarSlot {
    start: Date
    end: Date
    allDay: boolean
}

/** The working day, outside of which a week grid shades the hours. */
export interface WorkingHours {
    /** The hour the working day starts, as 8, or 8.5 for half past. */
    start: number
    /** The hour it ends. */
    end: number
    /** The weekdays worked, 0 for Sunday; Monday to Friday without it. */
    days?: readonly number[]
}

const WORKDAYS: readonly number[] = [1, 2, 3, 4, 5]

/** The stretches of a day outside the working hours, as hours from its midnight: the whole day when it is not worked. */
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
 * The stretch a press at minute `anchor` dragged to minute `at` covers, snapped to `step`: from the
 * anchor down to where the pointer is, or from there up to the anchor's step when dragged above it.
 */
export function stretchOf(anchor: number, at: number, step: number): { from: number; to: number } {
    const day = 24 * 60
    const start = Math.min(Math.max(Math.floor(anchor / step) * step, 0), day - step)
    const end = Math.min(Math.max(Math.round(at / step) * step, 0), day)
    return end > start ? { from: start, to: end } : { from: Math.min(end, start), to: start + step }
}

/** A day's wall date at `minute` from its midnight; past the day's end, the next day's. */
export function atMinute(day: Date, minute: number): Date {
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute)
}

/** A timed event placed in a day's column: which share of the width it takes, and where. */
export interface PlacedEvent<E extends CalendarEvent = CalendarEvent> {
    event: E
    /** Minutes from the day's midnight to the event's start and end, clipped to the day. */
    from: number
    to: number
    /** The column it stands in, counted from 0, and how many columns its cluster splits into. */
    column: number
    columns: number
}

/**
 * The timed events that touch `day`, laid out to split the width where they overlap: events that
 * overlap, directly or through others, form a cluster, each event takes the first column free at
 * its start, and every event of a cluster shares the cluster's column count. An event shorter
 * than `minMinutes` is laid out as if it lasted that long, since that is how tall it is drawn.
 */
export function layoutDay<E extends CalendarEvent>(events: readonly E[], day: Date, minMinutes = 30): PlacedEvent<E>[] {
    const dayStart = startOfDay(day)
    const dayEnd = endOfDay(day)
    const touching = events
        .filter((event) => event.allDay !== true && isBefore(event.start, dayEnd) && event.end > dayStart)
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
 * The minute of its day a time stands at on the wall clock, which is where a day's grid draws it:
 * 10:00 is minute 600 on a day the clocks change too, though more or fewer real minutes have
 * passed since midnight.
 */
export function gridMinute(date: Date): number {
    return Math.round(date.getHours() * 60 + date.getMinutes() + (date.getSeconds() + date.getMilliseconds() / 1000) / 60)
}

/** An all-day event placed on a strip of days: its first day's index, how many days it spans, and its row. */
export interface PlacedSpan<E extends CalendarEvent = CalendarEvent> {
    event: E
    start: number
    span: number
    row: number
}

/**
 * The all-day events that touch `days`, each clipped to them and set in the first row where it
 * fits, longer ones first, so the strip is as short as it can be.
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

/** The events on one day, all-day ones first, then by when they start. */
export function eventsOn<E extends CalendarEvent>(events: readonly E[], day: Date): E[] {
    const dayStart = startOfDay(day)
    const dayEnd = endOfDay(day)
    return events
        .filter((event) =>
            event.allDay === true
                ? startOfDay(event.start) <= dayStart && startOfDay(event.end) >= dayStart
                : isBefore(event.start, dayEnd) && event.end > dayStart,
        )
        .sort((a, b) => Number(b.allDay === true) - Number(a.allDay === true) || a.start.getTime() - b.start.getTime())
}

/** The days of the week that holds `day`. */
export function weekOf(day: Date, weekStartsOn: 0 | 1 = 1): Date[] {
    const start = startOfDay(addDays(day, -((day.getDay() - weekStartsOn + 7) % 7)))
    return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

/** The words every calendar view shares, with English defaults. */
export interface CalendarWords {
    allDay: string
    /** A time of day, as `09:30`. */
    time: (date: Date) => string
    /** An hour on the grid's gutter, given as a time on that hour, as `09:00`. */
    hour: (date: Date) => string
    /** A weekday's short name. */
    weekday: (date: Date) => string
    /** A day's number in its month. */
    dayNumber: (date: Date) => string
    /** The cue under the events a full day has no room for. */
    more: (count: number) => string
    now: string
    empty: string
    /** Said once an event is moved or resized from the keyboard: where it now is. */
    changed: (title: string, start: Date, end: Date, allDay: boolean) => string
    /** What an event that can be changed says of its keys. */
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
