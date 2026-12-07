// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { useAppearance, type AppearanceState } from './use-appearance'
import { useScheme, type SchemeState } from './use-scheme'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

// The system's scheme, as a media query that can change.
let systemIsDark = false
const changes = new Set<() => void>()
const matchMedia = (query: string) =>
    ({
        get matches() {
            return query.includes('dark') && systemIsDark
        },
        media: query,
        addEventListener: (_: string, listener: () => void) => changes.add(listener),
        removeEventListener: (_: string, listener: () => void) => changes.delete(listener),
    }) as unknown as MediaQueryList
const original = globalThis.matchMedia
const roots: Root[] = []

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    globalThis.matchMedia = matchMedia
})

afterAll(() => {
    globalThis.matchMedia = original
})

afterEach(() => {
    for (const root of roots.splice(0)) act(() => root.unmount())
    localStorage.clear()
    systemIsDark = false
    document.documentElement.className = ''
})

function probe<R>(hook: () => R) {
    const seen = { current: undefined as R }
    function Probe() {
        seen.current = hook()
        return null
    }
    const root = createRoot(document.createElement('div'))
    roots.push(root)
    act(() => root.render(<Probe />))
    return seen
}

const dark = () => document.documentElement.classList.contains('dark')

describe('useScheme', () => {
    it('follows the system until a scheme is chosen, wearing it on <html>', () => {
        const seen = probe<SchemeState>(() => useScheme())
        expect(seen.current.scheme).toBe('system')
        expect(seen.current.resolved).toBe('light')
        expect(dark()).toBe(false)
        systemIsDark = true
        act(() => {
            for (const change of changes) change()
        })
        expect(seen.current.resolved).toBe('dark')
        expect(dark()).toBe(true)
        act(() => seen.current.setScheme('light'))
        expect(seen.current.scheme).toBe('light')
        expect(dark()).toBe(false)
    })

    it('keeps every reader on the same choice, and a fallback stands only until one is made', () => {
        const one = probe<SchemeState>(() => useScheme('dark'))
        const two = probe<SchemeState>(() => useScheme())
        expect(one.current.scheme).toBe('dark')
        act(() => two.current.setScheme('light'))
        expect(one.current.scheme).toBe('light')
        expect(two.current.scheme).toBe('light')
    })
})

describe('useAppearance', () => {
    it('reads defaults until the person chooses, then keeps and wears the choice', () => {
        const seen = probe<AppearanceState>(() => useAppearance({ density: 'compact' }))
        expect(seen.current.settings.density).toBe('compact')
        act(() => seen.current.setSettings({ ...seen.current.settings, density: 'regular', scheme: 'dark' }))
        expect(seen.current.settings.density).toBe('regular')
        expect(seen.current.resolved).toBe('dark')
        expect(document.documentElement.getAttribute('data-density')).toBe('regular')
        expect(dark()).toBe(true)
    })

    it('gives a kept theme the app does not offer way to the default theme', () => {
        const seen = probe<AppearanceState>(() => useAppearance({ theme: 'paper' }, { themes: ['paper', 'steel'] }))
        act(() => seen.current.setSettings({ ...seen.current.settings, theme: 'contrast' }))
        expect(seen.current.settings.theme).toBe('paper')
    })
})
