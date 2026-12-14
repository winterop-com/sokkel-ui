// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Countdown } from './Countdown'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    vi.useRealTimers()
})

function mount(node: React.ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
}

describe('a Countdown keeping its own time', () => {
    it('empties by itself, turns critical near the end and calls onExpire once', () => {
        vi.useFakeTimers({ now: Date.parse('2026-11-02T09:01:45Z') })
        const expired = vi.fn()
        mount(<Countdown start="2026-11-02T09:00:00Z" end="2026-11-02T09:02:00Z" onExpire={expired} />)
        expect(host?.textContent).toBe('0:15')
        act(() => vi.advanceTimersByTime(6000))
        expect(host?.textContent).toBe('0:09')
        expect(host?.querySelector('[data-tone]')?.getAttribute('data-tone')).toBe('critical')
        expect(expired).not.toHaveBeenCalled()
        act(() => vi.advanceTimersByTime(10_000))
        expect(host?.textContent).toBe('Time is up')
        act(() => vi.advanceTimersByTime(5000))
        expect(expired).toHaveBeenCalledTimes(1)
    })
})
