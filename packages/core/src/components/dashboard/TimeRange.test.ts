import { describe, expect, test } from 'vitest'

import { DEFAULT_PRESETS, atTime, closedDays, daysSpanned, presetDays, rangeFits, rangeLabel, sameRange, timeOfDay } from './TimeRange'

describe('a custom range for a reader', () => {
    test('names both days and the year once', () => {
        expect(rangeLabel(new Date(2026, 9, 3), new Date(2026, 9, 17))).toBe('Oct 3 to Oct 17, 2026')
    })

    test('writes the times where an end is not at midnight, once for the day within one', () => {
        expect(rangeLabel(new Date(2026, 9, 3, 9), new Date(2026, 9, 17, 17, 30))).toBe('Oct 3, 09:00 to Oct 17, 2026, 17:30')
        expect(rangeLabel(new Date(2026, 9, 3, 9), new Date(2026, 9, 3, 17, 30))).toBe('Oct 3, 2026, 09:00 to 17:30')
        expect(rangeLabel(new Date(2026, 9, 3, 9), new Date(2026, 9, 3, 17, 30), 'en-US', 12)).toBe('Oct 3, 2026, 09:00 AM to 05:30 PM')
    })
})

describe('a time of day', () => {
    test('is read from a moment and set on a day', () => {
        expect(timeOfDay(new Date(2026, 9, 3, 7, 5))).toBe('07:05')
        expect(atTime(new Date(2026, 9, 3), '17:30')).toEqual(new Date(2026, 9, 3, 17, 30))
        expect(atTime(new Date(2026, 9, 3, 12), '06:15:30')).toEqual(new Date(2026, 9, 3, 6, 15, 30))
    })
})

describe('two ranges compared', () => {
    test('are the same for one preset or one span of days, built afresh or not', () => {
        expect(sameRange({ preset: '7d' }, { preset: '7d' })).toBe(true)
        expect(sameRange({ preset: '7d' }, { preset: '30d' })).toBe(false)
        const span = { from: new Date(2026, 9, 3), to: new Date(2026, 9, 17) }
        expect(sameRange(span, { from: new Date(2026, 9, 3), to: new Date(2026, 9, 17) })).toBe(true)
        expect(sameRange(span, { from: new Date(2026, 9, 3), to: new Date(2026, 9, 18) })).toBe(false)
        expect(sameRange(span, { preset: '7d' })).toBe(false)
    })
})

describe('the days a custom range may cover', () => {
    const october = (date: number, hours = 0) => new Date(2026, 9, date, hours)

    test('counts the days a span touches, both ends whole', () => {
        expect(daysSpanned(october(3), october(3))).toBe(1)
        expect(daysSpanned(october(3, 9), october(16, 17))).toBe(14)
        // Across the end of summer time, on the 25th in much of Europe, a day is still one.
        expect(daysSpanned(october(20), october(30))).toBe(11)
    })

    test('keeps to min, max and maxDays', () => {
        const limits = { min: october(1), max: october(20), maxDays: 14 }
        expect(rangeFits(october(7), october(20, 23), limits)).toBe(true)
        expect(rangeFits(october(6), october(20), limits)).toBe(false)
        expect(rangeFits(october(10), october(21), limits)).toBe(false)
        expect(rangeFits(new Date(2026, 8, 30), october(5), limits)).toBe(false)
        expect(rangeFits(october(1), october(31), {})).toBe(true)
    })

    test('closes the days outside the limits, and those out of reach of a first day', () => {
        expect(closedDays(undefined, {})).toEqual([])
        expect(closedDays(undefined, { min: october(1, 9), max: october(20, 9) })).toEqual([{ before: october(1) }, { after: october(20) }])
        expect(closedDays(october(18), { maxDays: 14 })).toEqual([{ before: october(5) }, { after: october(31) }])
    })

    test("reads a preset's days, a default one's from its span", () => {
        expect(DEFAULT_PRESETS.map(presetDays)).toEqual([1 / 24, 1, 7, 30, 90])
        expect(presetDays({ id: 'week', label: 'This week', days: 7 })).toBe(7)
        expect(presetDays({ id: '7d', label: 'Seven days' })).toBeUndefined()
    })
})
