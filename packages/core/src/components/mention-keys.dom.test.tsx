// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { Composer } from './Composer'
import type { ComposerMentions } from './Mentions'
import { MessageComposer } from './MessageComposer'
import { DropdownMenu, DropdownMenuTrigger } from './ui/dropdown-menu'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    // Base UI's menu, which MessageComposer's menus fetch after the first paint, is here before a test
    // draws, so it does not arrive after the file has ended.
    const warm = document.createElement('div')
    const warmRoot = createRoot(warm)
    await act(async () => {
        warmRoot.render(
            <DropdownMenu>
                <DropdownMenuTrigger>harbor</DropdownMenuTrigger>
            </DropdownMenu>,
        )
        await import('./ui/menu-engine')
        await new Promise((done) => setTimeout(done, 30))
    })
    act(() => warmRoot.unmount())
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

const PEOPLE = [
    { id: 'ada', name: 'Ada Berg' },
    { id: 'grace', name: 'Grace Holm' },
    { id: 'linus', name: 'Linus Dahl' },
]

type Draw = (mentions: ComposerMentions) => ReactElement

const composers: Record<string, Draw> = {
    Composer: (mentions) => <Composer value="Ask @" onValueChange={() => undefined} onSend={() => undefined} mentions={mentions} />,
    MessageComposer: (mentions) => (
        <MessageComposer value="Ask @" onValueChange={() => undefined} onSend={() => undefined} mentions={mentions} />
    ),
}

/** Draws the composer and presses each key in its text, giving whether each was kept from the text and the person chosen after. */
function press(element: ReactElement, keys: string[]): { kept: boolean[]; chosen: string | null } {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
    const area = host.querySelector('textarea')
    if (area === null) throw new Error('no text')
    const kept = keys.map((key) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        act(() => {
            area.dispatchEvent(event)
        })
        return event.defaultPrevented
    })
    const chosen = host.querySelector('[role="option"][aria-selected="true"]')?.textContent ?? null
    return { kept, chosen }
}

describe.each(Object.entries(composers))('%s Home and End', (_, draw) => {
    it('reach the last and the first person while the suggestions are open', () => {
        const toEnd = press(draw({ people: PEOPLE, defaultOpen: true }), ['End'])
        expect(toEnd.kept).toEqual([true])
        expect(toEnd.chosen).toContain('Linus Dahl')
        act(() => root?.unmount())
        const back = press(draw({ people: PEOPLE, defaultOpen: true }), ['End', 'Home'])
        expect(back.kept).toEqual([true, true])
        expect(back.chosen).toContain('Ada Berg')
    })

    it('are left to the caret while the suggestions are closed', () => {
        const closed = press(draw({ people: PEOPLE }), ['Home', 'End'])
        expect(closed.kept).toEqual([false, false])
        expect(closed.chosen).toBeNull()
    })
})
