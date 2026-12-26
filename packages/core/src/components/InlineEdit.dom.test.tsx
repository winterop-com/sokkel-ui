// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { InlineEdit } from './InlineEdit'
import { LocaleProvider } from './LocaleProvider'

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

/** Lets promises answer, timers run and the effects they set off finish. */
async function settle() {
    for (let round = 0; round < 4; round++) await act(async () => new Promise((done) => setTimeout(done, 10)))
}

async function mount(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    await act(async () => made.render(element))
    await settle()
    return host
}

async function key(target: HTMLElement, name: string) {
    await act(async () => void target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })))
    await settle()
}

/** Types text into an input as a browser does: the value set natively, then an input event. */
async function type(input: HTMLInputElement, text: string) {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    await act(async () => {
        set?.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await settle()
}

describe('a number edited in place', () => {
    it('opens on the number as it is written at rest, and saves a number typed with the decimal comma of the locale', async () => {
        const saved: unknown[] = []
        const at = await mount(
            <LocaleProvider locale="nb-NO">
                <InlineEdit label="Retries" editor="number" defaultValue={1.5} onSave={(value) => void saved.push(value)} />
            </LocaleProvider>,
        )
        expect(at.querySelector('button')?.textContent).toContain('1,5')
        await act(async () => at.querySelector('button')?.click())
        await settle()
        const input = at.querySelector('input') as HTMLInputElement
        expect(input.value).toBe('1,5')
        await type(input, '2,5')
        await key(input, 'Enter')
        expect(saved).toEqual([2.5])
    })

    it('opens on a draft that is not a number as it is given, and refuses it in place', async () => {
        const saved: unknown[] = []
        const at = await mount(
            <InlineEdit
                label="Retries"
                editor="number"
                value={2}
                defaultEditing={{ draft: '1,5' }}
                onSave={(value) => void saved.push(value)}
            />,
        )
        const input = at.querySelector('input') as HTMLInputElement
        // Where the decimal mark is a point, 1,5 is no number. The comma is not dropped to make 15.
        expect(input.value).toBe('1,5')
        await key(input, 'Enter')
        expect(saved).toEqual([])
        expect(at.querySelector('input')?.value).toBe('1,5')
    })
})
