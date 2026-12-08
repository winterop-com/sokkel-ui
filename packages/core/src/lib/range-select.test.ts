import { describe, expect, it } from 'vitest'

import { pressOf, rangeBetween, rangeSelect } from './range-select'

const ORDER = ['a', 'b', 'c', 'd', 'e']

describe('rangeBetween', () => {
    it('takes the run between two ids in either direction', () => {
        expect(rangeBetween(ORDER, 'b', 'd')).toEqual(['b', 'c', 'd'])
        expect(rangeBetween(ORDER, 'd', 'b')).toEqual(['b', 'c', 'd'])
        expect(rangeBetween(ORDER, 'c', 'c')).toEqual(['c'])
    })

    it('takes just the far end when either end is not shown', () => {
        expect(rangeBetween(ORDER, 'x', 'c')).toEqual(['c'])
    })
})

describe('rangeSelect', () => {
    it('selects only the item a plain press lands on, and anchors there', () => {
        expect(rangeSelect(ORDER, { selected: ['a', 'b'], anchor: 'a' }, 'd')).toEqual({ selected: ['d'], anchor: 'd' })
    })

    it('adds or takes away one item with Cmd or Ctrl', () => {
        expect(rangeSelect(ORDER, { selected: ['a'], anchor: 'a' }, 'c', { toggle: true })).toEqual({ selected: ['a', 'c'], anchor: 'c' })
        expect(rangeSelect(ORDER, { selected: ['a', 'c'], anchor: 'a' }, 'c', { toggle: true })).toEqual({ selected: ['a'], anchor: 'c' })
    })

    it('selects the run from the anchor with Shift, keeping the anchor', () => {
        const first = rangeSelect(ORDER, { selected: ['b'], anchor: 'b' }, 'd', { range: true })
        expect(first).toEqual({ selected: ['b', 'c', 'd'], anchor: 'b' })
        // A second Shift press moves the far end, back over the anchor.
        expect(rangeSelect(ORDER, first, 'a', { range: true })).toEqual({ selected: ['a', 'b'], anchor: 'b' })
    })

    it('adds the run to the selection with Shift and Cmd together', () => {
        expect(rangeSelect(ORDER, { selected: ['a', 'd'], anchor: 'd' }, 'e', { range: true, toggle: true })).toEqual({
            selected: ['a', 'd', 'e'],
            anchor: 'd',
        })
    })

    it('counts a Shift run from the last item chosen when there is no anchor yet', () => {
        expect(rangeSelect(ORDER, { selected: ['b'], anchor: null }, 'd', { range: true })).toEqual({
            selected: ['b', 'c', 'd'],
            anchor: 'b',
        })
    })

    it('selects as a plain press does on Shift without an anchor shown', () => {
        expect(rangeSelect(ORDER, { selected: [], anchor: null }, 'c', { range: true })).toEqual({ selected: ['c'], anchor: 'c' })
        expect(rangeSelect(ORDER, { selected: ['x'], anchor: 'x' }, 'c', { range: true })).toEqual({ selected: ['c'], anchor: 'c' })
    })
})

describe('pressOf', () => {
    it('reads Shift as a range and Cmd or Ctrl as a toggle', () => {
        expect(pressOf({ shiftKey: true, metaKey: false, ctrlKey: false })).toEqual({ range: true, toggle: false })
        expect(pressOf({ shiftKey: false, metaKey: false, ctrlKey: true })).toEqual({ range: false, toggle: true })
    })
})
