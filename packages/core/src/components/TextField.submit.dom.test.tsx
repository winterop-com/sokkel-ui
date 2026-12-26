// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { TextField, type TextFieldProps } from './TextField'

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
    vi.unstubAllGlobals()
})

/** Presses Enter in a text area, and says what it sent and whether the line was kept from breaking. */
function enter(props: Partial<TextFieldProps>, init: KeyboardEventInit = {}, touch = false) {
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: touch && /pointer: coarse/.test(query),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
    }))
    const sent: string[] = []
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() =>
        made.render(
            <TextField id="note" label="Note" multiline defaultValue="Held for grace" onSubmit={(value) => sent.push(value)} {...props} />,
        ),
    )
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init })
    act(() => {
        host?.querySelector('textarea')?.dispatchEvent(event)
    })
    return { sent, kept: event.defaultPrevented }
}

const SENT = { sent: ['Held for grace'], kept: true }
const LINE = { sent: [], kept: false }

describe('a text area with onSubmit', () => {
    it('is sent by Enter, with or without Mod, and Shift+Enter starts a line', () => {
        expect(enter({})).toEqual(SENT)
        expect(enter({}, { metaKey: true })).toEqual(SENT)
        expect(enter({}, { ctrlKey: true })).toEqual(SENT)
        expect(enter({}, { shiftKey: true })).toEqual(LINE)
        expect(enter({}, { altKey: true })).toEqual(LINE)
    })

    it('is sent by Mod+Enter alone with submitKey modEnter', () => {
        expect(enter({ submitKey: 'modEnter' })).toEqual(LINE)
        expect(enter({ submitKey: 'modEnter' }, { metaKey: true })).toEqual(SENT)
    })

    it('starts a line on a touch screen, which has no Shift, and still takes Mod+Enter', () => {
        expect(enter({}, {}, true)).toEqual(LINE)
        expect(enter({}, { metaKey: true }, true)).toEqual(SENT)
    })

    it('sends nothing while busy, read only or composing, and once for a key held down', () => {
        expect(enter({ busy: true }).sent).toEqual([])
        expect(enter({ readOnly: true }).sent).toEqual([])
        expect(enter({}, { isComposing: true }).sent).toEqual([])
        expect(enter({}, { repeat: true })).toEqual({ sent: [], kept: true })
    })

    it('starts lines only, without onSubmit', () => {
        expect(enter({ onSubmit: undefined })).toEqual(LINE)
    })
})
