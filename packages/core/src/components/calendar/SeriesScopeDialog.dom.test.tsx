// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { SeriesScopeDialog } from './SeriesScopeDialog'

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

/** Lets the dialog's engine, loaded after the first paint, arrive. */
const settle = () => act(async () => new Promise((done) => setTimeout(done, 30)))

describe('SeriesScopeDialog', () => {
    it('confirms a change with Enter on a choice, as Save does', async () => {
        const onChoose = vi.fn()
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
        act(() =>
            root?.render(
                <SeriesScopeDialog open onOpenChange={() => {}} action="change" event="Standup" defaultScope="all" onSelect={onChoose} />,
            ),
        )
        await settle()
        const choice = document.querySelector<HTMLElement>('[role="radio"][aria-checked="true"], input[type="radio"]:checked')
        expect(choice).not.toBeNull()
        act(() => {
            choice?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        })
        expect(onChoose).toHaveBeenCalledWith('all')
    })

    it('leaves a delete to a press on Delete: Enter on a choice confirms nothing', async () => {
        const onChoose = vi.fn()
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
        act(() =>
            root?.render(
                <SeriesScopeDialog open onOpenChange={() => {}} action="delete" event="Standup" defaultScope="all" onSelect={onChoose} />,
            ),
        )
        await settle()
        const choice = document.querySelector<HTMLElement>('[role="radio"][aria-checked="true"], input[type="radio"]:checked')
        act(() => {
            choice?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        })
        expect(onChoose).not.toHaveBeenCalled()
    })
})
