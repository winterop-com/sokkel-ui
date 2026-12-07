import { describe, expect, test } from 'vitest'

import { describeRepeat, repeatDates, type RepeatRule } from './repeat'

/** Thursday 3 December 2026 at 10:00. */
const FIRST = new Date(2026, 11, 3, 10)
const day = (month: number, date: number, hour = 10) => new Date(2026, month, date, hour)
const dates = (rule: RepeatRule | null, from: Date, to: Date, first = FIRST) =>
    repeatDates(rule, first, from, to).map((date) => date.toDateString())

describe('the times a rule falls on', () => {
    test('is the first time alone for an event that does not repeat', () => {
        expect(dates(null, day(11, 1), day(11, 31))).toEqual([FIRST.toDateString()])
        expect(dates(null, day(11, 4), day(11, 31))).toEqual([])
    })

    test('steps by the interval, keeping the first time of day', () => {
        const found = repeatDates({ frequency: 'daily', interval: 3 }, FIRST, day(11, 1), day(11, 13))
        expect(found.map((date) => [date.getDate(), date.getHours()])).toEqual([
            [3, 10],
            [6, 10],
            [9, 10],
            [12, 10],
        ])
    })

    test('falls on each weekday given in a weekly rule, every other week', () => {
        expect(dates({ frequency: 'weekly', interval: 2, weekdays: [1, 4] }, day(11, 1), day(11, 25))).toEqual(
            [day(11, 3), day(11, 14), day(11, 17)].map((date) => date.toDateString()),
        )
    })

    test('skips a month without the first day’s date', () => {
        const first = new Date(2027, 0, 31, 9)
        const found = repeatDates({ frequency: 'monthly' }, first, first, new Date(2027, 5, 1))
        expect(found.map((date) => date.getMonth())).toEqual([0, 2, 4])
    })

    test('ends on its last day, or after its count, times before the window still counted', () => {
        expect(dates({ frequency: 'weekly', until: '2026-12-17' }, day(11, 1), day(11, 31))).toHaveLength(3)
        expect(dates({ frequency: 'daily', count: 5 }, day(11, 6), day(11, 31))).toEqual(
            [day(11, 6), day(11, 7)].map((date) => date.toDateString()),
        )
    })
})

describe('a rule in words', () => {
    test('names the weekdays, the date or the day, and the end', () => {
        expect(describeRepeat({ frequency: 'weekly', weekdays: [4, 1] }, FIRST)).toBe('Every week on Monday and Thursday')
        expect(describeRepeat({ frequency: 'weekly', weekdays: [1, 2, 3, 4, 5] }, FIRST)).toBe('Every weekday')
        expect(describeRepeat({ frequency: 'monthly', interval: 2, count: 10 }, FIRST)).toBe('Every 2 months on the 3rd, 10 times')
        expect(describeRepeat({ frequency: 'yearly', until: '2030-12-03' }, FIRST)).toBe('Every year on December 3, until December 3, 2030')
        expect(describeRepeat({ frequency: 'daily', interval: 2 }, FIRST)).toBe('Every 2 days')
    })
})
