// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { MoneyField } from './MoneyField'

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

function draw(element: React.ReactElement): HTMLInputElement {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
    return host.querySelector('input') as HTMLInputElement
}

function type(input: HTMLInputElement, text: string) {
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
}

describe('MoneyField', () => {
    it('gives what is typed in minor units', () => {
        const heard: (number | null)[] = []
        const input = draw(<MoneyField id="cap" label="Cap" currency="USD" onValueChange={(value) => heard.push(value)} />)
        type(input, '12.34')
        type(input, '1,250.5')
        type(input, '')
        expect(heard).toEqual([1234, 125050, null])
    })

    it('refuses a sum finer than one minor unit and says so', () => {
        const heard: (number | null)[] = []
        const input = draw(
            <MoneyField id="cap" label="Cap" currency="USD" defaultValue={100} onValueChange={(value) => heard.push(value)} />,
        )
        type(input, '12.345')
        act(() => {
            input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
        })
        expect(heard).toEqual([null])
        expect(host?.innerHTML).toContain('Enter at most 2 decimals')
    })

    it('takes a whole yen and refuses a fraction of one', () => {
        const heard: (number | null)[] = []
        const input = draw(<MoneyField id="cap" label="Cap" currency="JPY" onValueChange={(value) => heard.push(value)} />)
        type(input, '1250')
        type(input, '1250.5')
        expect(heard).toEqual([1250, null])
    })
})
