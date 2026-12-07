// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { useRepeated, type Repeated } from './use-repeated'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    root = undefined
})

function steps(initial: readonly string[]) {
    const seen = { current: undefined as unknown as Repeated<string> }
    function Probe() {
        seen.current = useRepeated(initial, () => 'notify')
        return null
    }
    root = createRoot(document.createElement('div'))
    act(() => root?.render(<Probe />))
    return seen
}

describe('useRepeated', () => {
    it('keys each row once, and a key stays with its row as rows move and go', () => {
        const seen = steps(['fetch', 'transform', 'validate'])
        const [fetch, transform, validate] = seen.current.rows.map((row) => row.key)
        act(() => seen.current.move(0, 2))
        expect(seen.current.rows.map((row) => [row.key, row.value])).toEqual([
            [transform, 'transform'],
            [validate, 'validate'],
            [fetch, 'fetch'],
        ])
        act(() => seen.current.remove(validate))
        expect(seen.current.values).toEqual(['transform', 'fetch'])
    })

    it('adds a row with a key never used before, from make unless given a value', () => {
        const seen = steps(['fetch', 'upload'])
        const last = seen.current.rows[1].key
        act(() => seen.current.remove(last))
        act(() => seen.current.add())
        act(() => seen.current.add('validate'))
        const keys = seen.current.rows.map((row) => row.key)
        expect(new Set(keys).size).toBe(3)
        expect(keys).not.toContain(last)
        expect(seen.current.values).toEqual(['fetch', 'notify', 'validate'])
    })

    it('sets one row’s value by its key, leaving the rest', () => {
        const seen = steps(['fetch', 'upload'])
        act(() => seen.current.set(seen.current.rows[1].key, 'notify'))
        expect(seen.current.values).toEqual(['fetch', 'notify'])
    })
})
