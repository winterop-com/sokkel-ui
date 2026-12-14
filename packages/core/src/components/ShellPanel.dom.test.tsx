// @vitest-environment happy-dom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Shell, ShellPanel } from './Shell'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined
let width = 1440

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    vi.unstubAllGlobals()
    width = 1440
})

/** Answers `min-width` and `max-width` queries in pixels or rems against `width`. */
function stubMedia() {
    vi.stubGlobal('matchMedia', (query: string) => {
        const found = /\((min|max)-width:\s*([\d.]+)(px|rem)\)/.exec(query)
        const at = found === null ? 0 : Number(found[2]) * (found[3] === 'rem' ? 16 : 1)
        const matches = found === null ? false : found[1] === 'min' ? width >= at : width <= at
        return { matches, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }
    })
}

function mount(node: ReactNode) {
    stubMedia()
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
}

const toggle = () => host?.querySelector<HTMLButtonElement>('button[aria-pressed]')

describe('ShellPanel', () => {
    it('draws nothing outside a Shell', () => {
        mount(<ShellPanel defaultOpen>run detail</ShellPanel>)
        expect(host?.innerHTML).toBe('')
    })

    it('stands in place of the shell panel while mounted, and gives it back once gone', () => {
        function Screen() {
            const [shown, setShown] = useState(true)
            return (
                <Shell rail={null} panel={<aside>layers</aside>}>
                    <button type="button" onClick={() => setShown(false)}>
                        leave
                    </button>
                    {shown && (
                        <ShellPanel>
                            <aside>run detail</aside>
                        </ShellPanel>
                    )}
                </Shell>
            )
        }
        mount(<Screen />)
        expect(host?.textContent).toContain('run detail')
        expect(host?.textContent).not.toContain('layers')
        expect(toggle()?.getAttribute('aria-label')).toBe('Hide the details')
        act(() => host?.querySelector<HTMLButtonElement>('button:not([aria-pressed])')?.click())
        expect(host?.textContent).toContain('layers')
        expect(host?.textContent).not.toContain('run detail')
        expect(toggle()?.getAttribute('aria-label')).toBe('Hide the panel')
    })

    it('gives a shell without a panel one, held open by the screen and closed through onOpenChange', () => {
        const told = vi.fn()
        function Screen() {
            const [open, setOpen] = useState(true)
            return (
                <Shell rail={null}>
                    <ShellPanel
                        open={open}
                        onOpenChange={(next) => {
                            told(next)
                            setOpen(next)
                        }}
                        words={{ hide: 'Hide the run' }}
                    >
                        <aside>run detail</aside>
                    </ShellPanel>
                </Shell>
            )
        }
        mount(<Screen />)
        expect(host?.textContent).toContain('run detail')
        expect(toggle()?.getAttribute('aria-pressed')).toBe('true')
        expect(toggle()?.getAttribute('aria-label')).toBe('Hide the run')
        act(() => toggle()?.click())
        expect(told).toHaveBeenCalledWith(false)
        expect(toggle()?.getAttribute('aria-pressed')).toBe('false')
        expect(toggle()?.getAttribute('aria-label')).toBe('Show the details')
    })

    it('starts as defaultOpen says, on a narrow window as its sheet', () => {
        width = 390
        mount(
            <Shell rail={null}>
                <ShellPanel defaultOpen>
                    <aside>run detail</aside>
                </ShellPanel>
            </Shell>,
        )
        const sheet = host?.querySelector('[data-overlay]')
        expect(sheet?.textContent).toBe('run detail')
        expect(toggle()?.getAttribute('aria-pressed')).toBe('true')
        act(() => toggle()?.click())
        expect(toggle()?.getAttribute('aria-pressed')).toBe('false')
    })

    it('left to the shell, starts closed on a narrow window', () => {
        width = 390
        mount(
            <Shell rail={null}>
                <ShellPanel>
                    <aside>run detail</aside>
                </ShellPanel>
            </Shell>,
        )
        expect(toggle()?.getAttribute('aria-pressed')).toBe('false')
    })
})
