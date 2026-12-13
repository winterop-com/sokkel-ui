// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { useWakeLock, type WakeLockState } from './use-wake-lock'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
const seen: WakeLockState[] = []

function Probe({ active }: { active: boolean }) {
    seen.push(useWakeLock(active))
    return null
}

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    root = undefined
    seen.length = 0
    Reflect.deleteProperty(navigator, 'wakeLock')
})

async function draw(active: boolean) {
    root = createRoot(document.createElement('div'))
    await act(async () => root?.render(<Probe active={active} />))
}

describe('useWakeLock', () => {
    it('holds the lock, lets it go on leaving, and says when the browser refuses it or has none', async () => {
        const release = vi.fn(() => Promise.resolve())
        const request = vi.fn(() => Promise.resolve({ release, addEventListener: () => undefined }))
        Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
        await draw(true)
        expect(request).toHaveBeenCalledWith('screen')
        expect(seen.at(-1)).toBe('held')
        act(() => root?.unmount())
        expect(release).toHaveBeenCalled()
        root = undefined

        Object.defineProperty(navigator, 'wakeLock', { value: { request: () => Promise.reject(new Error('denied')) }, configurable: true })
        await draw(true)
        expect(seen.at(-1)).toBe('refused')
        act(() => root?.unmount())
        root = undefined

        Reflect.deleteProperty(navigator, 'wakeLock')
        await draw(true)
        expect(seen.at(-1)).toBe('unsupported')
    })

    it('takes nothing while off', async () => {
        const request = vi.fn()
        Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
        await draw(false)
        expect(request).not.toHaveBeenCalled()
        expect(seen.at(-1)).toBe('off')
    })
})
