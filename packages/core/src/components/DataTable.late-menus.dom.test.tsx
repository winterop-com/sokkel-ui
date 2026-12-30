// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'

import { ConversationHistory } from './ConversationHistory'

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

/** Draws the element and returns in the same turn, so no part that loads can be here yet. */
function drawAtOnce(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
}

const wait = () => act(async () => new Promise((done) => setTimeout(done, 20)))

/** Loads what the table loads by itself, and lets it take them. */
async function menusArrive() {
    await Promise.all([import('./table-parts'), import('./ui/context-menu-engine')])
    for (let round = 0; round < 6; round += 1) await wait()
}

const rowNow = () => document.querySelector<HTMLElement>('[data-row="a"]')

// This test must be the first: the parts of the menu load one time for all the tests of the file.
it('keeps the text that a person types in a row while the menus arrive, and takes the menus after it', async () => {
    const heard = vi.fn()
    drawAtOnce(
        <ConversationHistory
            conversations={[
                { id: 'a', title: 'Retry policy', time: 0 },
                { id: 'b', title: 'Pier map', time: 0 },
            ]}
            defaultRenaming="a"
            onRename={heard}
        />,
    )
    const field = document.querySelector('input')
    if (field === null) throw new Error('no field')
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, 'Retry rules')
        field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await menusArrive()
    expect(field.isConnected).toBe(true)
    expect(field.value).toBe('Retry rules')
    expect(rowNow()?.dataset.slot).not.toBe('context-menu-trigger')

    await act(async () => void field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })))
    await wait()
    expect(heard).toHaveBeenCalledWith('a', 'Retry rules')
    expect(rowNow()?.dataset.slot).toBe('context-menu-trigger')
})
