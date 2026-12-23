// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { DateField } from './DateField'
import { DateTimeField } from './DateTimeField'
import { NumberField } from './NumberField'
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

describe('a typed field whose text no longer reads', () => {
    it('gives null for its value, and the value again once the text reads', () => {
        const given = vi.fn()
        const input = mount(<DateField id="on" label="Runs on" defaultValue="2026-11-09" onValueChange={given} />)
        type(input, '2026-11-0')
        expect(given).toHaveBeenLastCalledWith(null)
        expect(input.value).toBe('2026-11-0')
        type(input, '2026-11-10')
        expect(given).toHaveBeenLastCalledWith('2026-11-10')
        expect(given).toHaveBeenCalledTimes(2)
    })

    it('keeps the text as typed when the app holds the value and takes the null', () => {
        const heard: (string | null)[] = []
        function Held() {
            const [value, setValue] = useState<string | null>('2026-11-09')
            return (
                <DateField
                    id="on"
                    label="Runs on"
                    value={value}
                    onValueChange={(next) => {
                        heard.push(next)
                        setValue(next)
                    }}
                />
            )
        }
        const input = mount(<Held />)
        type(input, 'next week')
        expect(heard).toEqual([null])
        expect(input.value).toBe('next week')
        act(() => input.dispatchEvent(new FocusEvent('focusout', { bubbles: true })))
        expect(input.value).toBe('next week')
        expect(input.getAttribute('aria-invalid')).toBe('true')
    })

    it('keeps the text as typed when the app keeps its last value rather than take the null', () => {
        const heard: (number | null)[] = []
        function Kept() {
            const [value, setValue] = useState<number | null>(3)
            return (
                <NumberField
                    id="retries"
                    label="Retries"
                    value={value}
                    onValueChange={(next) => {
                        heard.push(next)
                        if (next !== null) setValue(next)
                    }}
                />
            )
        }
        const input = mount(<Kept />)
        type(input, '3x')
        expect(heard).toEqual([null])
        expect(input.value).toBe('3x')
        type(input, '4')
        expect(heard).toEqual([null, 4])
        expect(input.value).toBe('4')
    })
})
