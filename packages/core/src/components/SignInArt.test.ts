import { describe, expect, it } from 'vitest'

import { HIGH, WIDE, contourMap, crossing, streetMap } from './SignInArt.shared'

describe('streetMap', () => {
    it('draws the same city for the same seed, and another for another', () => {
        expect(streetMap(11)).toEqual(streetMap(11))
        expect(streetMap(11).route).not.toEqual(streetMap(12).route)
    })

    it('runs the route from low on the left to high on the right, turning at crossings', () => {
        for (const seed of [1, 5, 11, 23, 40]) {
            const { avenues, streets, route } = streetMap(seed)
            const [startX, startY] = route[0]
            const [endX, endY] = route[route.length - 1]
            expect(endX).toBeGreaterThan(startX)
            expect(endY).toBeLessThan(startY)
            const corners = avenues.flatMap((avenue) => streets.map((street) => crossing(avenue, street)))
            for (const [x, y] of route) expect(corners.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 0.01)).toBe(true)
        }
    })

    it('keeps the route in the middle of the map, so a box of any shape that crops it keeps it whole', () => {
        for (const seed of [1, 5, 11, 23, 40]) {
            for (const [x, y] of streetMap(seed).route) {
                expect(x).toBeGreaterThan(WIDE * 0.2)
                expect(x).toBeLessThan(WIDE * 0.8)
                expect(y).toBeGreaterThan(HIGH * 0.2)
                expect(y).toBeLessThan(HIGH * 0.8)
            }
        }
    })
})

describe('contourMap', () => {
    it('draws the same country for the same seed, and another for another', () => {
        expect(contourMap(9)).toEqual(contourMap(9))
        expect(contourMap(9).levels).not.toEqual(contourMap(10).levels)
    })

    it('draws every level it is asked for, lighting one under the summit', () => {
        for (const seed of [1, 9, 17, 33]) {
            const map = contourMap(seed, { levels: 7 })
            expect(map.levels).toHaveLength(7)
            for (const level of map.levels) expect(level.startsWith('M')).toBe(true)
            expect(map.lit).toBeGreaterThanOrEqual(0)
            expect(map.lit).toBeLessThan(7)
        }
    })

    it('keeps the summit in the middle of the map, so a box of any shape that crops it keeps it whole', () => {
        for (const seed of [1, 9, 17, 33, 40]) {
            const [x, y] = contourMap(seed).summit
            expect(x).toBeGreaterThan(WIDE * 0.2)
            expect(x).toBeLessThan(WIDE * 0.8)
            expect(y).toBeGreaterThan(HIGH * 0.2)
            expect(y).toBeLessThan(HIGH * 0.8)
        }
    })
})
