import { describe, expect, test } from 'vitest'

import {
    DEFAULT_PRESETS,
    atTime,
    closedDays,
    daysSpanned,
    presetDays,
    presetFits,
    presetSpan,
    rangeFits,
    rangeLabel,
    sameRange,
    timeOfDay,
    type RangePreset,
} from './TimeRange'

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
        expect(presetDays({ id: 'q3', label: 'Q3', from: new Date(2026, 6, 1), to: new Date(2026, 8, 30) })).toBe(92)
    })
})

describe('the days a preset covers', () => {
    const october = (date: number, hours = 0) => new Date(2026, 9, date, hours)
    const [hour, day, week, month, quarter] = DEFAULT_PRESETS as [RangePreset, RangePreset, RangePreset, RangePreset, RangePreset]
    const september = { id: 'sep', label: 'September', from: new Date(2026, 8, 1), to: new Date(2026, 8, 30) }

    test('ends a relative preset on today, its days counted whole', () => {
        expect(presetSpan(week, october(20, 14))).toEqual({ from: october(14), to: october(20) })
        expect(presetSpan(day, october(20, 14))).toEqual({ from: october(20), to: october(20) })
        expect(presetSpan(hour, october(20, 14))).toEqual({ from: october(20), to: october(20) })
        expect(presetSpan({ id: 'quarter', label: 'This quarter' }, october(20))).toBeUndefined()
    })

    test('ends a relative preset on max where it falls before today, keeping its length', () => {
        expect(presetSpan(week, october(20), october(15, 9))).toEqual({ from: october(9), to: october(15) })
        expect(presetSpan(week, october(20), october(25))).toEqual({ from: october(14), to: october(20) })
    })

    test("keeps an absolute preset's own days, wherever today is", () => {
        expect(presetSpan(september, october(20), october(15))).toEqual({ from: new Date(2026, 8, 1), to: new Date(2026, 8, 30) })
    })

    test('turns off a preset that starts before min, rather than shortening it', () => {
        const limits = { min: new Date(2026, 8, 16), max: october(15) }
        expect(presetFits(month, october(20), limits)).toBe(true)
        expect(presetFits(quarter, october(20), limits)).toBe(false)
        // The same 30 days ending today rather than on the 15th would start on September 21st.
        expect(presetFits(month, october(20), { min: new Date(2026, 8, 17), max: october(15) })).toBe(false)
        expect(presetFits(month, october(20), { min: new Date(2026, 8, 17) })).toBe(true)
    })

    test('turns off a preset longer than maxDays, and an absolute one with a day outside min or max', () => {
        expect(presetFits(week, october(20), { maxDays: 7 })).toBe(true)
        expect(presetFits(month, october(20), { maxDays: 14 })).toBe(false)
        expect(presetFits(september, october(20), { min: new Date(2026, 8, 1), max: october(15) })).toBe(true)
        expect(presetFits(september, october(20), { min: new Date(2026, 8, 2) })).toBe(false)
        expect(presetFits(september, october(20), { max: new Date(2026, 8, 29) })).toBe(false)
        expect(presetFits({ id: 'quarter', label: 'This quarter' }, october(20), { min: october(19), maxDays: 1 })).toBe(true)
    })
})
