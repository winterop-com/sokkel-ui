// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { TextField } from './TextField'
import { Popover, PopoverTrigger } from './ui/popover'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    // Base UI's popover, which a page fetches after its first paint, is here before a test draws, so
    // it does not arrive after a test has ended.
    const warm = document.createElement('div')
    const warmRoot = createRoot(warm)
    await act(async () => {
        warmRoot.render(
            <Popover>
                <PopoverTrigger>harbor</PopoverTrigger>
            </Popover>,
        )
        await import('./ui/popover-engine')
        await new Promise((done) => setTimeout(done, 30))
    })
    act(() => warmRoot.unmount())
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
})

function draw(element: React.ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(element))
    return host
}

const press = (input: HTMLInputElement, key: string) =>
    act(() => {
        input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    })

describe('a busy text field', () => {
    it('holds its text read only, says it is busy and draws a spinner, the focus kept', () => {
        const box = draw(<TextField id="name" label="Name" defaultValue="nightly-export" busy />)
        const input = box.querySelector('input') as HTMLInputElement
        input.focus()
        expect(input.readOnly).toBe(true)
        expect(input.getAttribute('aria-busy')).toBe('true')
        expect(box.querySelector('[data-slot=field-busy]')).not.toBeNull()
        expect(document.activeElement).toBe(input)
    })

    it('calls neither onEnter nor onEscape until the work is done', () => {
        const onEnter = vi.fn()
        const onEscape = vi.fn()
        const field = (busy: boolean) => <TextField id="name" label="Name" busy={busy} onEnter={onEnter} onEscape={onEscape} />
        const box = draw(field(true))
        const input = box.querySelector('input') as HTMLInputElement
        press(input, 'Enter')
        press(input, 'Escape')
        expect(onEnter).not.toHaveBeenCalled()
        expect(onEscape).not.toHaveBeenCalled()
        act(() => root?.render(field(false)))
        expect(input.readOnly).toBe(false)
        expect(input.hasAttribute('aria-busy')).toBe(false)
        expect(box.querySelector('[data-slot=field-busy]')).toBeNull()
        press(input, 'Enter')
        press(input, 'Escape')
        expect(onEnter).toHaveBeenCalledOnce()
        expect(onEscape).toHaveBeenCalledOnce()
    })

    it('keeps its issue mark beside the spinner', () => {
        const box = draw(<TextField id="code" label="Code" error="Use lowercase letters." busy />)
        expect(box.querySelector('[data-slot=field-busy]')).not.toBeNull()
        expect(box.querySelector('[aria-haspopup=dialog]')).not.toBeNull()
    })
})
