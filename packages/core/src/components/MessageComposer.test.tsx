// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { MessageComposer, type MessageComposerProps } from './MessageComposer'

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

/** A composer holding its own text, as an app does, with the given props over it. */
function Held({ initial, ...props }: Partial<MessageComposerProps> & { initial: string }) {
    const [value, setValue] = useState(initial)
    return <MessageComposer value={value} onValueChange={setValue} onSend={() => {}} {...props} />
}

function mount(props: Partial<MessageComposerProps> & { initial?: string } = {}) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(<Held initial="" {...props} />))
    return host
}

const area = (at: HTMLElement) => at.querySelector('textarea') as HTMLTextAreaElement

function press(target: HTMLElement, init: KeyboardEventInit & { keyCode?: number }) {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
    if (init.keyCode !== undefined) Object.defineProperty(event, 'keyCode', { value: init.keyCode })
    act(() => {
        target.dispatchEvent(event)
    })
    return event
}

describe('MessageComposer files', () => {
    const csv = () => new File(['row,amount\n112,n/a\n'], 'orders-failed.csv', { type: 'text/csv' })

    it('holds the files picked, each with a remove button, and opens Send for them alone', () => {
        const at = mount({ attach: true })
        const send = at.querySelector('button[aria-label="Send"]') as HTMLButtonElement
        expect(send.disabled).toBe(true)
        const input = at.querySelector('input[type="file"]') as HTMLInputElement
        Object.defineProperty(input, 'files', { value: [csv()], configurable: true })
        act(() => {
            input.dispatchEvent(new Event('change', { bubbles: true }))
        })
        expect(at.textContent).toContain('orders-failed.csv')
        expect(at.textContent).toContain('CSV, 19 B')
        expect(send.disabled).toBe(false)
        act(() => (at.querySelector('button[aria-label="Remove orders-failed.csv"]') as HTMLButtonElement).click())
        expect(at.textContent).not.toContain('orders-failed.csv')
        expect(send.disabled).toBe(true)
    })

    it('hands the files held to onSend with the text, and lets them go', () => {
        const onSend = vi.fn()
        const onFilesChange = vi.fn()
        const file = csv()
        const at = mount({ initial: 'The rows', attach: true, files: [file], onFilesChange, onSend })
        press(area(at), { key: 'Enter' })
        expect(onSend).toHaveBeenCalledWith([file])
        expect(onFilesChange).toHaveBeenLastCalledWith([])
    })

    it('opens the browser picker from add with attach, and calls onAttach without it', () => {
        const onAttach = vi.fn()
        const plain = mount({ onAttach })
        expect(plain.querySelector('input[type="file"]')).toBeNull()
        act(() => (plain.querySelector('button[aria-label="Attach"]') as HTMLButtonElement).click())
        expect(onAttach).toHaveBeenCalledTimes(1)
        act(() => root?.unmount())
        const picking = mount({ attach: { accept: 'image/*' } })
        const input = picking.querySelector('input[type="file"]') as HTMLInputElement
        expect(input.accept).toBe('image/*')
        const click = vi.spyOn(input, 'click').mockImplementation(() => {})
        act(() => (picking.querySelector('button[aria-label="Attach"]') as HTMLButtonElement).click())
        expect(click).toHaveBeenCalledTimes(1)
    })
})

describe('MessageComposer', () => {
    it('sends on Enter and keeps Shift+Enter for a new line', () => {
        const onSend = vi.fn()
        const at = mount({ initial: 'nightly-export failed', onSend })
        const shifted = press(area(at), { key: 'Enter', shiftKey: true })
        expect(onSend).not.toHaveBeenCalled()
        expect(shifted.defaultPrevented).toBe(false)
        const plain = press(area(at), { key: 'Enter' })
        expect(onSend).toHaveBeenCalledTimes(1)
        expect(plain.defaultPrevented).toBe(true)
    })

    it('sends nothing for a blank message, and does not break the line either', () => {
        const onSend = vi.fn()
        const at = mount({ initial: '   \n ', onSend })
        const event = press(area(at), { key: 'Enter' })
        expect(onSend).not.toHaveBeenCalled()
        expect(event.defaultPrevented).toBe(true)
    })

    it('leaves an Enter that ends a word being composed to the input method', () => {
        const onSend = vi.fn()
        const at = mount({ initial: 'ada', onSend })
        press(area(at), { key: 'Enter', isComposing: true })
        press(area(at), { key: 'Enter', keyCode: 229 })
        expect(onSend).not.toHaveBeenCalled()
    })

    it('sends from its Send button, which is off while the message is blank', () => {
        const onSend = vi.fn()
        const at = mount({ initial: '', onSend })
        const button = at.querySelector<HTMLButtonElement>('button[aria-label="Send"]')
        expect(button).not.toBeNull()
        expect(button?.disabled).toBe(true)
        const text = area(at)
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(text), 'value')?.set
        act(() => {
            setter?.call(text, 'sync-inventory is done')
            text.dispatchEvent(new Event('input', { bubbles: true }))
        })
        const ready = at.querySelector<HTMLButtonElement>('button[aria-label="Send"]')
        expect(ready?.disabled).toBe(false)
        act(() => ready?.click())
        expect(onSend).toHaveBeenCalledTimes(1)
    })

    it('wraps the selection in the mark of a formatting button', () => {
        const at = mount({ initial: 'run the export' })
        const text = area(at)
        act(() => {
            text.focus()
            text.setSelectionRange(4, 7)
        })
        act(() => at.querySelector<HTMLButtonElement>('button[aria-label="Bold"]')?.click())
        expect(area(at).value).toBe('run **the** export')
    })

    it('says its words in the words it is given', () => {
        const at = mount({ initial: '', words: { placeholder: 'Skriv', send: 'Send nå' } })
        expect(area(at).placeholder).toBe('Skriv')
        expect(at.querySelector('button[aria-label="Send nå"]')).not.toBeNull()
    })
})
