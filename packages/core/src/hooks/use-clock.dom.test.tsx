// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { runningClocks, useClock } from './use-clock'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const roots: Root[] = []

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-17T09:00:00Z'))
})

afterEach(() => {
    for (const root of roots.splice(0)) act(() => root.unmount())
    vi.useRealTimers()
})

function clock(period: number | null) {
    const seen = { current: null as Date | null }
    function Probe() {
        seen.current = useClock(period)
        return null
    }
    const root = createRoot(document.createElement('div'))
    roots.push(root)
    act(() => root.render(<Probe />))
    return { seen, root }
}

describe('useClock', () => {
    it('ticks every period, one timer for every reader of that period', () => {
        const one = clock(1000)
        const two = clock(1000)
        expect(runningClocks()).toBe(1)
        act(() => vi.advanceTimersByTime(3000))
        expect(one.seen.current?.toISOString()).toBe('2026-11-17T09:00:03.000Z')
        expect(two.seen.current).toBe(one.seen.current)
    })

    it('stops its timer once the last reader is gone', () => {
        const one = clock(60_000)
        const two = clock(60_000)
        expect(runningClocks()).toBe(1)
        act(() => one.root.unmount())
        expect(runningClocks()).toBe(1)
        act(() => two.root.unmount())
        expect(runningClocks()).toBe(0)
    })

    it('starts from now when read again after a while unread', () => {
        const first = clock(5000)
        act(() => first.root.unmount())
        vi.setSystemTime(new Date('2026-11-17T10:00:00Z'))
        expect(clock(5000).seen.current?.toISOString()).toBe('2026-11-17T10:00:00.000Z')
    })

    it('reads no clock for null', () => {
        expect(clock(null).seen.current).toBeNull()
        expect(runningClocks()).toBe(0)
    })
})
