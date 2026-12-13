import { describe, expect, it } from 'vitest'

import { rowsThatFit } from './use-fit-rows.shared'

describe('rowsThatFit', () => {
    const bottoms = [40, 80, 120, 160, 200]

    it('keeps every row when all fit and nothing more is left out', () => {
        expect(rowsThatFit(bottoms, 200, 24)).toBe(5)
        expect(rowsThatFit([], 200, 24)).toBe(0)
    })

    it('keeps the rows that fit above the line saying how many more', () => {
        expect(rowsThatFit(bottoms, 150, 24)).toBe(3)
        expect(rowsThatFit(bottoms, 130, 24)).toBe(2)
    })

    it('leaves room for the line when the app leaves rows out, even with every given row in', () => {
        expect(rowsThatFit(bottoms, 210, 24, 4)).toBe(4)
        expect(rowsThatFit(bottoms, 400, 24, 4)).toBe(5)
    })
})
