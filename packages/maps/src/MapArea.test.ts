import { describe, expect, test } from 'vitest'

import { distance } from './geodesy'
import { areaHandles, boxArea, circleArea, drawnArea, moveHandle } from './MapArea.shared'

describe('areas drawn by hand', () => {
    test('a box is the same whichever two opposite corners it is drawn from', () => {
        const box = boxArea([10.8, 59.8], [10.6, 60])
        expect(box).toEqual(boxArea([10.6, 60], [10.8, 59.8]))
        expect(box.bounds).toEqual([10.6, 59.8, 10.8, 60])
        expect(box.positions).toEqual([
            [10.6, 59.8],
            [10.8, 59.8],
            [10.8, 60],
            [10.6, 60],
            [10.6, 59.8],
        ])
        expect(box.center).toEqual([10.7, 59.9])
    })

    test('a circle reaches its radius across the ground, its outline closed and bounded', () => {
        const circle = drawnArea('circle', [10.75, 59.91], [10.85, 59.91])
        expect(circle.radius).toBeCloseTo(distance([10.75, 59.91], [10.85, 59.91]), 6)
        expect(circle.positions[0]).toEqual(circle.positions.at(-1))
        for (const at of circle.positions) expect(distance(circle.center, at)).toBeCloseTo(circle.radius ?? 0, 0)
        const [west, south, east, north] = circle.bounds
        expect(west).toBeLessThan(10.75)
        expect(east).toBeGreaterThan(10.75)
        expect(south).toBeLessThan(59.91)
        expect(north).toBeGreaterThan(59.91)
    })

    test("a box's corner moves its two edges, and its middle moves it whole", () => {
        const box = boxArea([10, 59], [11, 60])
        expect(areaHandles(box).map((handle) => handle.key)).toEqual(['northwest', 'northeast', 'southeast', 'southwest', 'move'])
        expect(moveHandle(box, 'northeast', [11.5, 60.5]).bounds).toEqual([10, 59, 11.5, 60.5])
        expect(moveHandle(box, 'southwest', [9, 58]).bounds).toEqual([9, 58, 11, 60])
        // Past the opposite corner the box turns over.
        expect(moveHandle(box, 'northwest', [12, 58]).bounds).toEqual([11, 58, 12, 59])
        expect(moveHandle(box, 'move', [11, 60]).bounds).toEqual([10.5, 59.5, 11.5, 60.5])
    })

    test("a circle's center moves it, and its edge sets its radius", () => {
        const circle = circleArea([10, 60], 10_000)
        const [middle, edge] = areaHandles(circle)
        expect(middle).toEqual({ key: 'move', at: [10, 60] })
        expect(distance([10, 60], edge.at)).toBeCloseTo(10_000, 0)
        expect(moveHandle(circle, 'move', [11, 61])).toMatchObject({ center: [11, 61], radius: 10_000 })
        expect(moveHandle(circle, 'radius', [10, 60.2]).radius).toBeCloseTo(distance([10, 60], [10, 60.2]), 6)
    })
})
