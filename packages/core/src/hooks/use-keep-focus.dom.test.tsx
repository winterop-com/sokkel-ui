// @vitest-environment happy-dom
import { act, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { useKeepFocus } from './use-keep-focus'
import { forgetFocus } from './use-keep-focus.shared'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

// The test page has no layout: a control is as far down as its data-y says.
beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (this: HTMLElement) {
        return (this.closest('.hidden') === null ? [{}] : []) as unknown as DOMRectList
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const y = Number(this.dataset.y ?? 0)
        return { left: 0, right: 10, top: y, bottom: y + 10 } as DOMRect
    })
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    vi.restoreAllMocks()
})

function Kept({ children }: { children: ReactNode }) {
    useKeepFocus()
    return <main>{children}</main>
}

/** Files with a Remove button each; the row after a removed one moves into its place. */
function Files({ then }: { then?: () => void }) {
    const [files, setFiles] = useState(['orders.csv', 'stock.csv', 'plan.pdf'])
    return (
        <ul>
            {files.map((file, index) => (
                <li key={file}>
                    <button type="button" data-y={index * 20} onClick={() => (setFiles(files.filter((one) => one !== file)), then?.())}>
                        Remove {file}
                    </button>
                </li>
            ))}
        </ul>
    )
}

/** Two buttons that replace each other, as the edge of a rail has. */
function Fold() {
    const [folded, setFolded] = useState(false)
    return (
        <nav>
            {folded ? (
                <button key="open" type="button" onClick={() => setFolded(false)}>
                    Open
                </button>
            ) : (
                <button key="fold" type="button" onClick={() => setFolded(true)}>
                    Fold
                </button>
            )}
        </nav>
    )
}

/** Files that a dialog outside the page removes. */
function Asks() {
    const [files, setFiles] = useState(['orders.csv', 'stock.csv'])
    const [asked, setAsked] = useState<string>()
    const answer = (left: string[]) => (setFiles(left), setAsked(undefined))
    return (
        <ul>
            {files.map((file, index) => (
                <li key={file}>
                    <button type="button" data-y={index * 20} onClick={() => setAsked(file)}>
                        Delete {file}
                    </button>
                </li>
            ))}
            {asked !== undefined &&
                createPortal(
                    <div role="dialog">
                        <button type="button" onClick={() => answer(files.filter((one) => one !== asked))}>
                            Yes
                        </button>
                        <button type="button" onClick={() => answer(files)}>
                            No
                        </button>
                    </div>,
                    document.body,
                )}
        </ul>
    )
}

/** A list that a narrow window replaces with the open row, by a class. */
function Mail() {
    const [open, setOpen] = useState(false)
    return (
        <div>
            <div className={open ? 'hidden' : undefined}>
                <button type="button" onClick={() => setOpen(true)}>
                    Harbor launch
                </button>
            </div>
            {open && (
                <button type="button" onClick={() => setOpen(false)}>
                    Back
                </button>
            )}
        </div>
    )
}

let saved = () => {}

/** A form that is off while it saves. */
function Saves() {
    const [saving, setSaving] = useState(false)
    saved = () => setSaving(false)
    return (
        <form>
            <input disabled={saving} />
            <button type="button" disabled={saving} onClick={() => setSaving(true)}>
                Save
            </button>
            <button type="button" data-y={20}>
                Cancel
            </button>
        </form>
    )
}

async function draw(children: ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    const made = root
    await act(async () => made.render(<Kept>{children}</Kept>))
}

const button = (name: string) => [...document.querySelectorAll('button')].find((one) => one.textContent === name)
const later = (wait = 80) => act(async () => new Promise((done) => setTimeout(done, wait)))

const key = (type: 'keydown' | 'keyup') =>
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true }))

/** Enter on a button, as a browser does it: the key down, a click without a pointer, and the key up. */
async function enter(name: string, { up = true, wait = 80 } = {}) {
    act(() => button(name)?.focus())
    await act(async () => {
        key('keydown')
        button(name)?.click()
    })
    if (up) await act(async () => void key('keyup'))
    await later(wait)
}

const now = () => (document.activeElement === document.body ? 'nothing' : document.activeElement?.textContent)

describe('useKeepFocus', () => {
    it('gives the focus to the row that moves into the place of a removed one, and after the last to the one before', async () => {
        await draw(<Files />)
        await enter('Remove stock.csv')
        expect(now()).toBe('Remove plan.pdf')
        await enter('Remove plan.pdf')
        expect(now()).toBe('Remove orders.csv')
    })

    it('leaves the focus on the page when nothing is left near it', async () => {
        await draw(
            <>
                <Files />
                <button type="button" data-y={500}>
                    Elsewhere
                </button>
            </>,
        )
        for (const file of ['orders.csv', 'stock.csv', 'plan.pdf']) await enter(`Remove ${file}`)
        expect(now()).toBe('nothing')
    })

    it('follows a button that another one replaces', async () => {
        await draw(<Fold />)
        await enter('Fold')
        expect(now()).toBe('Open')
        await enter('Open')
        expect(now()).toBe('Fold')
    })

    it('goes on from a control that a class hides, and leaves one that only lost the focus', async () => {
        await draw(<Mail />)
        await enter('Harbor launch')
        // A browser takes the focus from an element that is not drawn anymore.
        act(() => button('Harbor launch')?.blur())
        await later()
        expect(now()).toBe('Back')
        await enter('Back')
        expect(now()).toBe('Harbor launch')
        act(() => button('Harbor launch')?.blur())
        await later()
        expect(now()).toBe('nothing')
    })

    it('moves nothing after a press with a pointer', async () => {
        await draw(<Fold />)
        act(() => button('Fold')?.focus())
        await act(async () => {
            button('Fold')?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
            button('Fold')?.click()
        })
        await later()
        expect(now()).toBe('nothing')
    })

    it('moves nothing when a page change puts the focus itself', async () => {
        await draw(<Files then={forgetFocus} />)
        await enter('Remove stock.csv')
        expect(now()).toBe('nothing')
    })

    it('waits until the key is up, so a held Enter does not press the next control', async () => {
        await draw(<Files />)
        await enter('Remove orders.csv', { up: false })
        expect(now()).toBe('nothing')
        await act(async () => void key('keyup'))
        await later()
        expect(now()).toBe('Remove stock.csv')
    })

    it('gives the focus back to a button that is off while it saves, also after the focus moved on', async () => {
        await draw(<Saves />)
        await enter('Save')
        expect(button('Save')?.disabled).toBe(true)
        expect(now()).not.toBe('Cancel')
        await act(async () => saved())
        expect(now()).toBe('Save')
        await enter('Save', { wait: 600 })
        expect(now()).toBe('Cancel')
        await act(async () => saved())
        expect(now()).toBe('Save')
    })

    it('goes to the row after the one that a dialog removed, because the control that opened it is gone too', async () => {
        await draw(<Asks />)
        await enter('Delete orders.csv')
        act(() => button('Yes')?.focus())
        await enter('Yes')
        expect(now()).toBe('Delete stock.csv')
        await enter('Delete stock.csv')
        act(() => button('No')?.focus())
        await enter('No')
        expect(now()).toBe('Delete stock.csv')
    })

    it('never goes from a text field to a button', async () => {
        await draw(<Saves />)
        const field = document.querySelector('input')
        act(() => field?.focus())
        await act(async () => {
            key('keydown')
            button('Save')?.click()
        })
        await act(async () => void key('keyup'))
        await later(600)
        expect(now()).not.toBe('Cancel')
        await act(async () => saved())
        expect(document.activeElement).toBe(field)
    })
})
