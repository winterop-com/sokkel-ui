// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { DocumentTabs } from './DocumentTabs'
import { PaneTabs } from './PaneTabs'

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

const NAMES = ['tides', 'harbor', 'quay']

/** Three tabs that close; the one after a closed tab, or else the one before it, is shown next. With `asks`, the app asks first. */
function Strip({ pane, asks = false }: { pane: boolean; asks?: boolean }) {
    const [ids, setIds] = useState(NAMES)
    const [shown, setShown] = useState('harbor')
    const [asked, setAsked] = useState<string>()
    const close = (id: string) => {
        const left = ids.filter((one) => one !== id)
        if (id === shown) setShown(left[Math.min(ids.indexOf(id), left.length - 1)])
        setIds(left)
    }
    const remove = asks ? setAsked : close
    const tabs = ids.map((id) => ({ id, label: id, closable: true }))
    return (
        <>
            {pane ? (
                <PaneTabs label="Open" tabs={tabs} value={shown} onValueChange={setShown} onRemove={remove} />
            ) : (
                <DocumentTabs tabs={tabs} active={shown} onActiveChange={setShown} onRemove={remove} />
            )}
            {asked !== undefined && (
                // oxlint-disable-next-line jsx-a11y/no-autofocus
                <button type="button" autoFocus onClick={() => close(asked)}>
                    Close it
                </button>
            )}
        </>
    )
}

async function draw(strip: React.ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    const made = root
    await act(async () => made.render(strip))
}

const tabs = () => [...(host?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])]
const named = (name: string) => tabs().find((tab) => tab.textContent?.trim() === name)
const press = (key: string) =>
    act(async () => {
        document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    })

describe.each([
    ['DocumentTabs', false],
    ['PaneTabs', true],
])('a tab of %s closed with the keyboard', (_, pane) => {
    it.each(['Delete', 'Backspace'])('goes on %s, and the tab shown next has the focus', async (key) => {
        await draw(<Strip pane={pane} />)
        act(() => named('harbor')?.focus())
        expect(document.activeElement?.getAttribute('aria-keyshortcuts')).toBe('Delete')
        await press(key)
        expect(tabs().map((tab) => tab.textContent?.trim())).toEqual(['tides', 'quay'])
        expect(document.activeElement).toBe(named('quay'))
        await press(key)
        expect(document.activeElement).toBe(named('tides'))
    })

    it('leaves the focus in a question that the app asks first', async () => {
        await draw(<Strip pane={pane} asks />)
        act(() => named('harbor')?.focus())
        await press('Delete')
        expect(tabs()).toHaveLength(3)
        const question = document.activeElement as HTMLElement
        expect(question.textContent).toBe('Close it')
        await act(async () => question.click())
        expect(tabs()).toHaveLength(2)
        expect(document.activeElement).toBe(question)
    })
})
