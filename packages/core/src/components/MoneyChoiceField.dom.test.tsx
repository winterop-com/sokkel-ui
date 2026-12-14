// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { MoneyChoiceField } from './MoneyChoiceField'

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

function draw(element: React.ReactElement): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
    return host
}

const press = (box: HTMLElement, text: string) =>
    act(() => {
        ;[...box.querySelectorAll('button')].find((button) => button.textContent === text)?.click()
    })

const pressed = (box: HTMLElement) => [...box.querySelectorAll('button[aria-pressed="true"]')].map((button) => button.textContent)

describe('MoneyChoiceField', () => {
    it('chooses nothing until a press, then gives the sum in minor units', () => {
        const heard: (number | null)[] = []
        const box = draw(
            <MoneyChoiceField id="budget" label="Budget" currency="USD" amounts={[5000, 10000]} onValueChange={(sum) => heard.push(sum)} />,
        )
        expect(pressed(box)).toEqual([])
        expect(box.textContent).toContain('$50')
        press(box, '$100')
        expect(heard).toEqual([10000])
        expect(pressed(box)).toEqual(['$100'])
    })

    it('opens a money field on Other, with the focus in it', () => {
        const heard: (number | null)[] = []
        const box = draw(
            <MoneyChoiceField id="budget" label="Budget" currency="USD" amounts={[5000]} onValueChange={(sum) => heard.push(sum)} />,
        )
        expect(box.querySelector('input')).toBeNull()
        press(box, 'Other')
        const input = box.querySelector('input')
        expect(input).not.toBeNull()
        expect(document.activeElement).toBe(input)
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '72.50')
            input?.dispatchEvent(new Event('input', { bubbles: true }))
        })
        expect(heard).toEqual([7250])
        expect(pressed(box)).toEqual(['Other'])
    })

    it('opens Other with a given sum that is none of those offered', () => {
        const box = draw(<MoneyChoiceField id="budget" label="Budget" currency="USD" amounts={[5000]} defaultValue={7250} />)
        expect(pressed(box)).toEqual(['Other'])
        expect(box.querySelector('input')?.value).toBe('72.50')
    })
})
