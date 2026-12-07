// @vitest-environment happy-dom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { PaletteGroup } from '../components/CommandPalette'
import { CommandRegistry, useCommandRegistry, useCommands } from './use-commands'
import { useRegisteredShortcuts, useShortcuts, type KeyBinding } from './use-shortcuts'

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
    root = undefined
    host = undefined
})

function draw(node: ReactNode) {
    if (root === undefined) {
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
    }
    const made = root
    act(() => made.render(node))
}

const key = (name: string, target: EventTarget = document.body) =>
    act(() => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
    })

function Screen({ bindings, version = 0 }: { bindings: KeyBinding[]; version?: number }) {
    useShortcuts(bindings, [version])
    return null
}

let listed: readonly KeyBinding[] = []
function Listed() {
    listed = useRegisteredShortcuts()
    return null
}

describe('useShortcuts outside a shell', () => {
    it('answers its keys on the window while mounted, and not once unmounted', () => {
        const run = vi.fn()
        draw(<Screen bindings={[{ id: 'refresh', key: 'r', run }]} />)
        key('r')
        expect(run).toHaveBeenCalledTimes(1)
        draw(null)
        key('r')
        expect(run).toHaveBeenCalledTimes(1)
    })

    it('stays quiet while typing in a field, unless the binding asks', () => {
        const quiet = vi.fn()
        const heard = vi.fn()
        draw(
            <>
                <input aria-label="Search" />
                <Screen
                    bindings={[
                        { id: 'quiet', key: 'r', run: quiet },
                        { id: 'heard', key: 'Escape', inFields: true, run: heard },
                    ]}
                />
            </>,
        )
        const field = host?.querySelector('input') as HTMLInputElement
        key('r', field)
        key('Escape', field)
        expect(quiet).not.toHaveBeenCalled()
        expect(heard).toHaveBeenCalledTimes(1)
    })

    it('sets its bindings again when a dep changes, running the new one, and lists those with a label', () => {
        const first = vi.fn()
        const second = vi.fn()
        draw(
            <>
                <Screen bindings={[{ id: 'go', key: 'g', label: 'Go', run: first }]} version={1} />
                <Listed />
            </>,
        )
        expect(listed.map((binding) => binding.label)).toContain('Go')
        draw(
            <>
                <Screen bindings={[{ id: 'go', key: 'g', label: 'Go to runs', run: second }]} version={2} />
                <Listed />
            </>,
        )
        key('g')
        expect(first).not.toHaveBeenCalled()
        expect(second).toHaveBeenCalledTimes(1)
        expect(listed.map((binding) => binding.label)).toContain('Go to runs')
        expect(listed.map((binding) => binding.label)).not.toContain('Go')
    })
})

const group = (title: string): PaletteGroup => ({ title, commands: [] })

let palette: readonly PaletteGroup[] = []

function Palette({ children }: { children: ReactNode }) {
    const { registry, groups } = useCommandRegistry()
    palette = groups
    return <CommandRegistry.Provider value={registry}>{children}</CommandRegistry.Provider>
}

function Commands({ groups, version = 0 }: { groups: PaletteGroup[]; version?: number }) {
    useCommands(groups, [version])
    return null
}

describe('useCommands', () => {
    it('adds each screen’s groups in the order they first came, keeps that place when set again, and takes them away on unmount', () => {
        draw(
            <Palette>
                <Commands key="runs" groups={[group('Runs')]} />
                <Commands key="jobs" groups={[group('Jobs')]} />
            </Palette>,
        )
        expect(palette.map((one) => one.title)).toEqual(['Runs', 'Jobs'])
        draw(
            <Palette>
                <Commands key="runs" groups={[group('Runs of harbor')]} version={1} />
                <Commands key="jobs" groups={[group('Jobs')]} />
            </Palette>,
        )
        expect(palette.map((one) => one.title)).toEqual(['Runs of harbor', 'Jobs'])
        draw(
            <Palette>
                <Commands key="jobs" groups={[group('Jobs')]} />
            </Palette>,
        )
        expect(palette.map((one) => one.title)).toEqual(['Jobs'])
    })

    it('does nothing outside a registry', () => {
        expect(() => draw(<Commands groups={[group('Runs')]} />)).not.toThrow()
    })
})
