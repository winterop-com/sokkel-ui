import { describe, expect, it } from 'vitest'

import { scrubbed, scrubBy } from './use-scrub.shared'

describe('scrubBy', () => {
    it('moves a step a pixel, and a tenth of one fine', () => {
        expect(scrubBy(10, 5, { step: 2 })).toBe(20)
        expect(scrubBy(10, -5, { step: 2, fine: true })).toBe(9)
    })

    it('stops at the bounds, so a drag back moves the value at once', () => {
        const past = scrubBy(95, 40, { step: 1, min: 0, max: 100 })
        expect(past).toBe(100)
        expect(scrubBy(past, -1, { step: 1, min: 0, max: 100 })).toBe(99)
        expect(scrubBy(3, -10, { step: 1, min: 0 })).toBe(0)
    })
})

describe('scrubbed', () => {
    it('falls on the grid of steps from min, or from 0', () => {
        expect(scrubbed(7.3, { step: 5 })).toBe(5)
        expect(scrubbed(7.6, { step: 5, min: 1 })).toBe(6)
    })

    it('writes no more decimals than the step has, one more when fine', () => {
        expect(scrubbed(0.1 + 0.2, { step: 0.1 })).toBe(0.3)
        expect(scrubbed(0.30000000000000004, { step: 0.05 })).toBe(0.3)
        expect(scrubbed(0.123, { step: 0.1, fine: true })).toBe(0.12)
        expect(scrubbed(0.7, { step: 0.7, fine: true })).toBe(0.7)
    })

    it('keeps within the bounds', () => {
        expect(scrubbed(12, { step: 5, max: 11 })).toBe(11)
        expect(scrubbed(-3, { step: 1, min: 0 })).toBe(0)
    })
})
