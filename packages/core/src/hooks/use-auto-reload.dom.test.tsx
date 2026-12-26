// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { useAutoReload } from './use-auto-reload'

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

describe('useAutoReload', () => {
    it('passes over a read of the build that throws at once, and keeps the page drawn', async () => {
        // Not an async function: it throws in the call, before it gives a promise.
        const readBuild = vi.fn((): Promise<string | undefined> => {
            throw new Error('No token')
        })
        const reload = vi.fn()
        function Probe() {
            const reason = useAutoReload({ build: 'a1', readBuild, reload })
            return <p>{reason ?? 'running'}</p>
        }
        const host = document.createElement('div')
        const made = createRoot(host)
        root = made
        await act(async () => made.render(<Probe />))
        await act(async () => new Promise((done) => setTimeout(done, 10)))
        expect(readBuild).toHaveBeenCalledTimes(1)
        expect(host.textContent).toBe('running')
        expect(reload).not.toHaveBeenCalled()
    })
})
