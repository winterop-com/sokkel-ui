// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { CommandPalette, type CommandPaletteProps, type PaletteGroup } from './CommandPalette'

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

function draw(element: ReactElement) {
    if (root === undefined) {
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
    }
    act(() => root?.render(element))
}

const input = () => {
    const found = document.querySelector<HTMLInputElement>('[data-slot="command-input"]')
    if (found === null) throw new Error('no search')
    return found
}

/** Presses a key in the search, and says whether the palette took it. */
function press(key: string, init: KeyboardEventInit = {}): boolean {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    act(() => {
        input().dispatchEvent(event)
    })
    return event.defaultPrevented
}

/** Types into the search, as the browser tells React of it. */
function type(text: string) {
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input(), text)
        input().dispatchEvent(new Event('input', { bubbles: true }))
    })
}

const active = () => document.querySelector('[cmdk-item][data-selected="true"]')?.getAttribute('data-value')

function setup(props: Partial<CommandPaletteProps> = {}) {
    const run = vi.fn()
    const tab = vi.fn()
    const onOpenChange = vi.fn()
    const onActiveChange = vi.fn()
    const groups: PaletteGroup[] = [
        {
            title: 'Jobs',
            commands: [
                { id: 'sync-inventory', label: 'sync-inventory', onSelect: () => run('sync-inventory'), tab: { verb: 'Runs', run: tab } },
                { id: 'nightly-export', label: 'nightly-export', onSelect: () => run('nightly-export') },
                { id: 'import-orders', label: 'import-orders', onSelect: () => run('import-orders') },
            ],
        },
    ]
    const element = (more: Partial<CommandPaletteProps> = {}) => (
        <CommandPalette
            open
            inPage
            onOpenChange={onOpenChange}
            onActiveChange={onActiveChange}
            groups={groups}
            foot={{ hints: [{ label: 'Actions', keys: ['⌘', 'K'] }] }}
            {...props}
            {...more}
        />
    )
    draw(element())
    return { run, tab, onOpenChange, onActiveChange, element }
}

describe('CommandPalette in the page', () => {
    it('is a search landmark with no dialog, its search focused', () => {
        setup()
        expect(document.querySelector('[role="search"]')?.getAttribute('aria-label')).toBe('Command palette')
        expect(document.querySelector('[role="dialog"]')).toBeNull()
        expect(document.activeElement).toBe(input())
    })

    it('runs a row on Enter and closes nothing', () => {
        const { run, onOpenChange } = setup()
        press('Enter')
        expect(run).toHaveBeenCalledWith('sync-inventory')
        expect(onOpenChange).not.toHaveBeenCalled()
    })

    it('runs the active row’s second action on Tab, and leaves Tab alone on a row without one', () => {
        const { tab, run } = setup()
        expect(press('Tab', { shiftKey: true })).toBe(false)
        expect(press('Tab')).toBe(true)
        expect(tab).toHaveBeenCalledTimes(1)
        expect(run).not.toHaveBeenCalled()
        press('ArrowDown')
        expect(press('Tab')).toBe(false)
        expect(tab).toHaveBeenCalledTimes(1)
    })

    it('moves with Ctrl+N and Ctrl+P, and leaves Ctrl+J, Ctrl+K and Mod+K to the app', () => {
        setup()
        press('n', { ctrlKey: true })
        expect(active()).toContain('nightly-export')
        press('p', { ctrlKey: true })
        expect(active()).toContain('sync-inventory')
        expect(press('j', { ctrlKey: true })).toBe(false)
        expect(press('k', { ctrlKey: true })).toBe(false)
        expect(press('k', { metaKey: true })).toBe(false)
        expect(active()).toContain('sync-inventory')
    })

    it('empties the search on Escape, then goes a step back, then asks to close', () => {
        const onBack = vi.fn()
        const onQueryChange = vi.fn()
        const { onOpenChange, element } = setup({ trail: [{ label: 'harbor' }], onBack, onQueryChange, defaultQuery: 'night' })
        press('Escape')
        expect(onQueryChange).toHaveBeenCalledWith('')
        expect(input().value).toBe('')
        expect(onBack).not.toHaveBeenCalled()
        press('Escape')
        expect(onBack).toHaveBeenCalledTimes(1)
        expect(onOpenChange).not.toHaveBeenCalled()
        draw(element({ trail: [] }))
        press('Escape')
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('goes a step back on Backspace in an empty search, not on one held down', () => {
        const onBack = vi.fn()
        setup({ trail: [{ label: 'harbor' }], onBack })
        press('Backspace', { repeat: true })
        expect(onBack).not.toHaveBeenCalled()
        press('Backspace')
        expect(onBack).toHaveBeenCalledTimes(1)
        type('n')
        press('Backspace')
        expect(onBack).toHaveBeenCalledTimes(1)
    })

    it('keeps the order it is given with filter given, whatever is typed', () => {
        setup({ filter: 'given', defaultQuery: 'zzz' })
        const rows = [...document.querySelectorAll('[cmdk-item]')].map((row) => row.textContent)
        expect(rows).toEqual(['sync-inventory', 'nightly-export', 'import-orders'])
    })

    it('is active on the app’s row until the reader moves, and tells each one', () => {
        const { onActiveChange, element } = setup({ defaultActive: 'import-orders' })
        expect(onActiveChange.mock.calls).toEqual([['import-orders']])
        press('ArrowUp')
        expect(onActiveChange).toHaveBeenLastCalledWith('nightly-export')
        draw(element())
        expect(active()).toContain('nightly-export')
        type('zzz')
        expect(onActiveChange).toHaveBeenLastCalledWith(undefined)
    })

    it('draws the search alone while folded, and only asks to unfold', () => {
        const onFoldedChange = vi.fn()
        const { run } = setup({ folded: true, onFoldedChange })
        expect(document.querySelector('[cmdk-item]')).toBeNull()
        for (const key of ['ArrowDown', 'Enter', 'Tab']) expect(press(key)).toBe(true)
        expect(onFoldedChange.mock.calls).toEqual([[false], [false], [false]])
        expect(run).not.toHaveBeenCalled()
        expect(input().getAttribute('aria-expanded')).toBe('false')
    })

    it('lets a running command go on Stop waiting, and stays', async () => {
        let signal: AbortSignal | undefined
        const { onOpenChange } = setup({
            busyRelease: 5,
            groups: [
                {
                    title: 'Jobs',
                    commands: [
                        {
                            id: 'rebuild-index',
                            label: 'rebuild-index',
                            onSelect: (run) => {
                                signal = run?.signal
                                return new Promise(() => undefined)
                            },
                        },
                    ],
                },
            ],
        })
        press('Enter')
        press('Escape')
        expect(signal?.aborted).toBe(false)
        await act(() => new Promise<void>((done) => setTimeout(done, 30)))
        press('Escape')
        expect(signal?.aborted).toBe(true)
        expect(onOpenChange).not.toHaveBeenCalled()
        expect(document.querySelector('[role="status"][aria-label="Running"]')).toBeNull()
    })

    it('says the app’s keys and Tab’s verb in the foot', () => {
        setup()
        const foot = host?.textContent ?? ''
        expect(foot).toContain('Actions⌘K')
        expect(foot).toContain('RunsTab')
        expect(foot).not.toContain('Command palette')
    })
})

describe('CommandPalette over the page', () => {
    it('goes a step back too, and Tab runs a row’s second action', () => {
        const onBack = vi.fn()
        const { tab, onOpenChange } = setup({ inPage: false, trail: [{ label: 'harbor' }], onBack })
        press('Backspace')
        expect(onBack).toHaveBeenCalledTimes(1)
        press('Tab')
        expect(tab).toHaveBeenCalledTimes(1)
        press('Enter')
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })
})
