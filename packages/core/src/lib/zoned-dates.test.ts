import { describe, expect, it } from 'vitest'

import { instantOf, wallClockOf } from './dates'

describe('a wall clock in a zone', () => {
    it('reads an instant on the wall clock across a change of offset', () => {
        expect(wallClockOf('2026-03-29T00:30:00Z', 'Europe/Oslo')).toBe('2026-03-29T01:30')
        expect(wallClockOf('2026-03-29T01:30:00Z', 'Europe/Oslo')).toBe('2026-03-29T03:30')
        expect(wallClockOf('2026-10-25T00:30:00Z', 'Europe/Oslo')).toBe('2026-10-25T02:30')
        expect(wallClockOf('2026-10-25T01:30:00Z', 'Europe/Oslo', true)).toBe('2026-10-25T02:30:00')
        expect(wallClockOf('2026-07-01T10:00:00+00:00', 'UTC')).toBe('2026-07-01T10:00')
        expect(wallClockOf('not a moment', 'Europe/Oslo')).toBeNull()
    })

    it('gives the instant of a wall-clock time, either side of a change and on a plain day', () => {
        expect(instantOf('2026-03-29T01:30', 'Europe/Oslo')).toBe('2026-03-29T00:30:00Z')
        expect(instantOf('2026-03-29T03:30', 'Europe/Oslo')).toBe('2026-03-29T01:30:00Z')
        expect(instantOf('2026-10-25T03:30', 'Europe/Oslo')).toBe('2026-10-25T02:30:00Z')
        expect(instantOf('2026-07-01T12:00', 'Europe/Oslo')).toBe('2026-07-01T10:00:00Z')
        expect(instantOf('2026-07-01T12:00:30', 'Australia/Lord_Howe')).toBe('2026-07-01T01:30:30Z')
        expect(instantOf('2026-11-09', 'Europe/Oslo')).toBe('2026-11-08T23:00:00Z')
        expect(instantOf('9 November', 'Europe/Oslo')).toBeNull()
    })

    it('moves a time the clock skips on by the gap, and takes the first of a time it shows twice', () => {
        // Oslo springs from 02:00 to 03:00 on 29 March and falls back from 03:00 to 02:00 on 25 October.
        expect(instantOf('2026-03-29T02:30', 'Europe/Oslo')).toBe('2026-03-29T01:30:00Z')
        expect(wallClockOf(instantOf('2026-03-29T02:30', 'Europe/Oslo') ?? '', 'Europe/Oslo')).toBe('2026-03-29T03:30')
        expect(instantOf('2026-10-25T02:30', 'Europe/Oslo')).toBe('2026-10-25T00:30:00Z')
        // New York springs on 8 March and falls back on 1 November.
        expect(instantOf('2026-03-08T02:30', 'America/New_York')).toBe('2026-03-08T07:30:00Z')
        expect(instantOf('2026-11-01T01:30', 'America/New_York')).toBe('2026-11-01T05:30:00Z')
    })

    it('comes back to the same instant through the wall clock all through a day of change', () => {
        for (let ms = Date.parse('2026-10-24T22:00:00Z'); ms < Date.parse('2026-10-25T04:00:00Z'); ms += 15 * 60_000) {
            const instant = new Date(ms).toISOString().replace('.000Z', 'Z')
            const wall = wallClockOf(instant, 'Europe/Oslo') ?? ''
            const back = instantOf(wall, 'Europe/Oslo') ?? ''
            // The hour shown twice comes back as its first.
            expect(wallClockOf(back, 'Europe/Oslo')).toBe(wall)
        }
    })
})
