import { describe, expect, it } from 'vitest'

import { inView, pixelOf, pressAt, pressAxes, steppedTo } from './press'

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri']

/** An engine with plots of 100 by 40 from 20 in, one under the other 60 apart, each with five categories along `dim`. */
const engineOf = (dim: 'x' | 'y', plots = 1) => {
    const start = (grid: number) => (dim === 'x' ? { along: 20, across: 10 + grid * 60 } : { along: 20 + grid * 60, across: 10 })
    return {
        containPixel: (finder: unknown, [x, y]: number[]) => {
            const grid = (finder as { gridIndex: number }).gridIndex
            const [along, across] = dim === 'x' ? [x, y] : [y, x]
            const from = start(grid)
            return grid < plots && along >= from.along && along <= from.along + 100 && across >= from.across && across <= from.across + 40
        },
        convertFromPixel: (_: unknown, pixel: number) => (pixel - 30) / 20,
        convertToPixel: (_: unknown, index: number) => 30 + index * 20,
    } as unknown as Parameters<typeof pressAt>[0]
}

describe('a press in a chart', () => {
    const upright = pressAxes({ xAxis: { type: 'category', data: DAYS }, yAxis: { type: 'value' } })

    it('finds the one direction with categories, and none in a heatmap', () => {
        expect(upright.map((axis) => [axis.dim, axis.index, axis.grid])).toEqual([['x', 0, 0]])
        const lying = pressAxes({ xAxis: { type: 'value' }, yAxis: { type: 'category', data: DAYS } })
        expect(lying.map((axis) => axis.dim)).toEqual(['y'])
        expect(pressAxes({ xAxis: { type: 'category', data: DAYS }, yAxis: { type: 'category', data: DAYS } })).toEqual([])
        expect(pressAxes({ series: [] })).toEqual([])
    })

    it('gives the nearest category anywhere in the plot, and none beside it', () => {
        expect(pressAt(engineOf('x'), upright, 72, 12)).toEqual({ index: 2, category: 'wed' })
        expect(pressAt(engineOf('x'), upright, 120, 50)).toEqual({ index: 4, category: 'fri' })
        expect(pressAt(engineOf('x'), upright, 10, 30)).toBeUndefined()
        expect(pressAt(engineOf('x'), upright, 72, 55)).toBeUndefined()
    })

    it('gives the category in each stacked panel, and in bars that lie', () => {
        const axis = { type: 'category', data: DAYS }
        const stacked = pressAxes({ xAxis: [axis, { ...axis, gridIndex: 1 }], yAxis: [{ type: 'value' }, { type: 'value' }] })
        expect(pressAt(engineOf('x', 2), stacked, 90, 80)).toEqual({ index: 3, category: 'thu' })
        const lying = pressAxes({ xAxis: { type: 'value' }, yAxis: { type: 'category', data: [{ value: 'mon' }, 'tue'] } })
        expect(pressAt(engineOf('y'), lying, 30, 31)).toEqual({ index: 0, category: 'mon' })
    })

    it('reads the part in view and the middle of the plot', () => {
        const view = inView(engineOf('x'), upright[0], { width: 140, height: 60 })
        expect(view).toEqual({ first: 0, last: 4, middle: 30 })
        expect(pixelOf(engineOf('x'), upright[0], 2, 30)).toEqual({ x: 70, y: 30 })
    })

    it('steps only among the categories in view', () => {
        const view = { first: 2, last: 4 }
        expect(['Home', 'End', 'ArrowRight', 'ArrowLeft'].map((key) => steppedTo(key, null, view))).toEqual([2, 4, 2, 4])
        expect([steppedTo('ArrowRight', 4, view), steppedTo('ArrowLeft', 2, view), steppedTo('ArrowDown', 2, view)]).toEqual([4, 2, 3])
        expect(steppedTo('a', 2, view)).toBeUndefined()
    })
})
