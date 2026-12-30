import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { eventsOn, gridMinute, layoutDay, layoutSpans, offHours, stretchOf, weekOf, type CalendarEvent } from './events'

const at = (day: number, hour: number, minute = 0) => new Date(2026, 10, day, hour, minute)

const timed = (id: string, from: Date, to: Date): CalendarEvent => ({ id, title: id, start: from, end: to })

describe('a day of timed events', () => {
    test('gives events that do not overlap the full width', () => {
        const placed = layoutDay([timed('a', at(5, 9), at(5, 10)), timed('b', at(5, 10), at(5, 11))], at(5, 0))
        expect(placed.map((item) => [item.event.id, item.column, item.columns])).toEqual([
            ['a', 0, 1],
            ['b', 0, 1],
        ])
    })

    test('splits a cluster of overlapping events into columns, reusing a column once it is free', () => {
        const placed = layoutDay(
            [
                timed('review', at(5, 13), at(5, 14)),
                timed('one-on-one', at(5, 13), at(5, 13, 30)),
                timed('deploy', at(5, 13, 30), at(5, 14, 15)),
                timed('later', at(5, 15), at(5, 16)),
            ],
            at(5, 0),
        )
        expect(placed.map((item) => [item.event.id, item.column, item.columns])).toEqual([
            ['review', 0, 2],
            ['one-on-one', 1, 2],
            ['deploy', 1, 2],
            ['later', 0, 1],
        ])
    })

    test('lays a short event out at the height it is drawn', () => {
        const placed = layoutDay([timed('blip', at(5, 9), at(5, 9, 5)), timed('next', at(5, 9, 15), at(5, 10))], at(5, 0))
        expect(placed.map((item) => item.columns)).toEqual([2, 2])
    })

    test('clips an event that crosses midnight to the day', () => {
        const [placed] = layoutDay([timed('overnight', at(4, 23), at(5, 2))], at(5, 0))
        expect([placed.from, placed.to]).toEqual([0, 120])
    })

    test('holds an event that takes no time on the day in which it starts, also at midnight', () => {
        for (const hour of [0, 12]) {
            const events = [timed('nightly-export', at(5, hour), at(5, hour))]
            expect([4, 5, 6].map((day) => layoutDay(events, at(day, 0)).length)).toEqual([0, 1, 0])
            expect([4, 5, 6].map((day) => eventsOn(events, at(day, 0)).length)).toEqual([0, 1, 0])
        }
    })

    test('leaves an event that ends at midnight out of the next day', () => {
        const events = [timed('late', at(4, 22), at(5, 0))]
        expect([4, 5].map((day) => eventsOn(events, at(day, 0)).length)).toEqual([1, 0])
    })
})

describe('all-day events', () => {
    const week = weekOf(at(5, 9))

    test('start on the Monday of the week', () => {
        expect(week[0]).toEqual(at(2, 0))
        expect(week).toHaveLength(7)
    })

    test('stack into the fewest rows, clipped to the strip', () => {
        const spans = layoutSpans(
            [
                { id: 'call', title: 'call', start: at(2, 0), end: at(4, 0), allDay: true },
                { id: 'away', title: 'away', start: at(5, 0), end: at(9, 0), allDay: true },
                { id: 'release', title: 'release', start: at(3, 0), end: at(3, 0), allDay: true },
            ],
            week,
        )
        expect(spans.map((item) => [item.event.id, item.start, item.span, item.row])).toEqual([
            ['call', 0, 3, 0],
            ['release', 1, 1, 1],
            ['away', 3, 4, 0],
        ])
    })

    test('come first among the events of a day', () => {
        const events = [
            timed('standup', at(5, 9, 15), at(5, 9, 30)),
            { id: 'away', title: 'away', start: at(5, 0), end: at(6, 0), allDay: true },
        ]
        expect(eventsOn(events, at(5, 0)).map((event) => event.id)).toEqual(['away', 'standup'])
        expect(eventsOn(events, at(6, 0)).map((event) => event.id)).toEqual(['away'])
    })
})

/** Runs the tests of a describe block in Europe/Oslo, whose clocks change on 2026-03-29 and 2026-10-25. */
function inOslo() {
    let zone: string | undefined
    beforeAll(() => {
        zone = process.env.TZ
        process.env.TZ = 'Europe/Oslo'
    })
    afterAll(() => {
        if (zone === undefined) delete process.env.TZ
        else process.env.TZ = zone
    })
}

describe('a day the clocks change', () => {
    inOslo()

    test('places an event by the wall clock', () => {
        for (const [month, day] of [
            [2, 29],
            [9, 25],
        ]) {
            const start = new Date(2026, month, day, 10)
            const event = timed('standup', start, new Date(2026, month, day, 11))
            const [placed] = layoutDay([event], new Date(2026, month, day))
            expect([placed.from, placed.to], `${month + 1}-${day}`).toEqual([600, 660])
            expect(gridMinute(start)).toBe(600)
        }
    })
})

describe('a stretch drawn on empty time', () => {
    test('runs from the snapped press down to the snapped pointer', () => {
        expect(stretchOf(9 * 60 + 7, 10 * 60 + 40, 15)).toEqual({ from: 9 * 60, to: 10 * 60 + 45 })
    })

    test('runs up to the end of the pressed step when dragged above it, and is never shorter than a step', () => {
        expect(stretchOf(9 * 60 + 7, 8 * 60 + 20, 15)).toEqual({ from: 8 * 60 + 15, to: 9 * 60 + 15 })
        expect(stretchOf(9 * 60 + 7, 9 * 60 + 2, 15)).toEqual({ from: 9 * 60, to: 9 * 60 + 15 })
    })

    test('stays inside the day', () => {
        expect(stretchOf(23 * 60 + 55, 25 * 60, 15)).toEqual({ from: 23 * 60 + 45, to: 24 * 60 })
    })
})

describe('the hours outside the working day', () => {
    test('are the morning before and the evening after on a day worked, and the whole of one not worked', () => {
        expect(offHours(at(16, 0), { start: 8, end: 17 })).toEqual([
            [0, 8],
            [17, 24],
        ])
        expect(offHours(at(21, 0), { start: 8, end: 17 })).toEqual([[0, 24]])
        expect(offHours(at(21, 0), { start: 0, end: 24, days: [6] })).toEqual([])
    })
})
