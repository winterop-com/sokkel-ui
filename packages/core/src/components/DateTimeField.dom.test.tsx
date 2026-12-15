// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { DateField } from './DateField'
import { DateTimeField } from './DateTimeField'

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
})

function mount(node: React.ReactNode): HTMLInputElement {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(node))
    const input = host.querySelector('input')
    if (input === null) throw new Error('no input')
    return input
}

function type(input: HTMLInputElement, text: string) {
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
}

describe('a date and time field that holds an instant in a zone', () => {
    it('shows the instant on the zone wall clock and gives back the instant typed, across a change of offset', () => {
        const given = vi.fn()
        const input = mount(
            <DateTimeField
                id="at"
                label="Runs at"
                zone="Europe/Oslo"
                valueAs="instant"
                defaultValue="2026-10-25T00:30:00Z"
                onValueChange={given}
            />,
        )
        expect(input.value).toBe('2026-10-25 02:30')
        type(input, '2026-10-25 03:30')
        expect(given).toHaveBeenLastCalledWith('2026-10-25T02:30:00Z')
        type(input, '2026-03-29 02:30')
        expect(given).toHaveBeenLastCalledWith('2026-03-29T01:30:00Z')
    })

    it('shows the zone after the moment, or the words given for it', () => {
        mount(<DateTimeField id="at" label="Runs at" zone="Europe/Oslo" zoneLabel="Oslo time" valueAs="instant" />)
        expect(host?.textContent).toContain('Oslo time')
    })

    it('reads a day in the zone and gives its first moment there', () => {
        const given = vi.fn()
        const input = mount(
            <DateField
                id="on"
                label="Runs on"
                zone="Europe/Oslo"
                valueAs="instant"
                defaultValue="2026-11-08T23:30:00Z"
                onValueChange={given}
            />,
        )
        expect(input.value).toBe('2026-11-09')
        type(input, '2026-03-29')
        expect(given).toHaveBeenLastCalledWith('2026-03-28T23:00:00Z')
    })
})
