// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { createStore, useStore, useStoreValue } from './use-store'
import { useStored } from './use-stored'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const roots: Root[] = []

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    for (const root of roots.splice(0)) act(() => root.unmount())
    localStorage.clear()
})

/** Calls a hook in a component of its own, keeping what it answered last and how often it drew. */
function probe<R>(hook: () => R) {
    const seen = { current: undefined as R, draws: 0 }
    function Probe() {
        seen.current = hook()
        seen.draws += 1
        return null
    }
    const root = createRoot(document.createElement('div'))
    roots.push(root)
    act(() => root.render(<Probe />))
    return seen
}

interface Player {
    position: number
    track: string
}

describe('useStore', () => {
    it('draws again whenever the store changes, and keeps the store’s own value', () => {
        const store = createStore<Player>({ position: 0, track: 'harbor' })
        const seen = probe(() => useStore(store))
        const next = { position: 5, track: 'harbor' }
        act(() => store.set(next))
        expect(seen.current).toBe(next)
        act(() => store.update((now) => ({ ...now, track: 'juniper' })))
        expect(seen.current).toEqual({ position: 5, track: 'juniper' })
    })
})

describe('useStoreValue', () => {
    const track = (player: Player) => player.track

    it('draws again only when the fact it reads changes', () => {
        const store = createStore<Player>({ position: 0, track: 'harbor' })
        const seen = probe(() => useStoreValue(store, track))
        const before = seen.draws
        act(() => store.update((now) => ({ ...now, position: 1 })))
        act(() => store.update((now) => ({ ...now, position: 2 })))
        expect(seen.draws).toBe(before)
        expect(seen.current).toBe('harbor')
        act(() => store.update((now) => ({ ...now, track: 'larkspur' })))
        expect(seen.draws).toBe(before + 1)
        expect(seen.current).toBe('larkspur')
    })
})

describe('useStored', () => {
    it('reads the initial value while nothing is kept, and keeps what is set as JSON under the prefixed key', () => {
        const seen = probe(() => useStored('rail', { width: 240 }, { prefix: 'tidevann.' }))
        expect(seen.current[0]).toEqual({ width: 240 })
        act(() => seen.current[1]({ width: 300 }))
        expect(seen.current[0]).toEqual({ width: 300 })
        expect(localStorage.getItem('tidevann.rail')).toBe('{"width":300}')
    })

    it('takes a function of the value kept now, and forgets it on reset', () => {
        const seen = probe(() => useStored('count', 1))
        act(() => seen.current[1]((now) => now + 1))
        act(() => seen.current[1]((now) => now + 1))
        expect(seen.current[0]).toBe(3)
        act(() => seen.current[2]())
        expect(seen.current[0]).toBe(1)
        expect(localStorage.getItem('count')).toBeNull()
    })

    it('reads the initial value over a kept one that does not parse or that check refuses, and normalize repairs one it lets through', () => {
        localStorage.setItem('broken', '{not json')
        localStorage.setItem('width', '"wide"')
        localStorage.setItem('clamped', '9000')
        const broken = probe(() => useStored('broken', 7))
        const refused = probe(() => useStored('width', 240, { check: (value) => typeof value === 'number' }))
        const repaired = probe(() => useStored('clamped', 240, { normalize: (value) => Math.min(value, 600) }))
        expect(broken.current[0]).toBe(7)
        expect(refused.current[0]).toBe(240)
        expect(repaired.current[0]).toBe(600)
    })

    it('follows a change made under the same key by another hook and by a store', () => {
        const one = probe(() => useStored('tab', 'runs'))
        const two = probe(() => useStored('tab', 'runs'))
        act(() => one.current[1]('steps'))
        expect(two.current[0]).toBe('steps')
        const store = createStore('runs', { key: 'tab' })
        act(() => store.set('jobs'))
        expect(one.current[0]).toBe('jobs')
        expect(two.current[0]).toBe('jobs')
    })

    it('follows a change made in another tab', () => {
        const seen = probe(() => useStored('folded', false))
        localStorage.setItem('folded', 'true')
        act(() => {
            window.dispatchEvent(new StorageEvent('storage', { key: 'folded', newValue: 'true' }))
        })
        expect(seen.current[0]).toBe(true)
    })
})
