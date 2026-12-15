// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { ChoiceList } from './ChoiceList'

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

const OPTIONS = [
    { value: 'stop', label: 'Stop the run' },
    { value: 'continue', label: 'Continue' },
    { value: 'retry', label: 'Retry the step' },
] as const

/** A choice list holding its own value, with every change it reports counted. */
function draw(readOnly: boolean) {
    const heard: string[] = []
    function Held() {
        const [value, setValue] = useState<string>('continue')
        return (
            <ChoiceList
                label="When a step fails"
                options={OPTIONS}
                value={value}
                readOnly={readOnly}
                onValueChange={(next) => {
                    heard.push(next)
                    setValue(next)
                }}
            />
        )
    }
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(<Held />))
    const radios = () => [...(host?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])]
    const checked = () => radios().findIndex((radio) => radio.getAttribute('aria-checked') === 'true')
    return { host, heard, radios, checked }
}

function key(target: HTMLElement, name: string) {
    act(() => {
        target.focus()
        target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
    })
    act(() => {
        target.dispatchEvent(new KeyboardEvent('keyup', { key: name, bubbles: true, cancelable: true }))
    })
}

/**
 * An arrow from one radio to another as a browser plays it: the key, then the focus moving, which
 * chooses the radio it lands on. The page here lays nothing out, so the move is made by hand.
 */
function arrow(from: HTMLElement, to: HTMLElement, name: string) {
    key(from, name)
    act(() => to.focus())
}

describe('ChoiceList readOnly', () => {
    it('changes the choice by a press and by the arrows when it is not read only', () => {
        const list = draw(false)
        act(() => list.radios()[2].click())
        expect(list.checked()).toBe(2)
        arrow(list.radios()[2], list.radios()[0], 'ArrowDown')
        expect(list.checked()).toBe(0)
        expect(list.heard).toEqual(['retry', 'stop'])
    })

    it('says it is read only and keeps the choice through presses, rows, arrows and Space', () => {
        const list = draw(true)
        const group = list.host.querySelector('[role="radiogroup"]')
        expect(group?.getAttribute('aria-readonly')).toBe('true')
        act(() => list.radios()[2].click())
        act(() => list.host.querySelectorAll('label')[0].click())
        arrow(list.radios()[1], list.radios()[2], 'ArrowDown')
        arrow(list.radios()[2], list.radios()[1], 'ArrowUp')
        arrow(list.radios()[1], list.radios()[0], 'ArrowUp')
        key(list.radios()[2], ' ')
        expect(list.checked()).toBe(1)
        expect(list.heard).toEqual([])
    })

    it('draws no hover fill or pointer on a read-only row', () => {
        const rows = [...draw(true).host.querySelectorAll('label')]
        expect(rows.some((row) => /hover:bg-hover|cursor-pointer/.test(row.className))).toBe(false)
    })
})
