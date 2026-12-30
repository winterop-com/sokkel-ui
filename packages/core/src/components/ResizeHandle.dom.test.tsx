// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { ResizeHandle } from './ResizeHandle'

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

function mount(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
    return host.firstElementChild as HTMLElement
}

const panel = document.createElement('aside')
Object.defineProperty(panel, 'offsetWidth', { value: 240 })
const HANDLE = { target: { current: panel }, axis: 'x', min: 100, max: 500, onSize: () => undefined, label: 'Resize' } as const

describe('a resize handle for a screen reader', () => {
    it('gives the size that is drawn when the app gives none', () => {
        const handle = mount(<ResizeHandle {...HANDLE} />)
        expect(handle.getAttribute('role')).toBe('separator')
        expect(handle.getAttribute('aria-valuenow')).toBe('240')
    })

    it('gives the size of the app', () => {
        expect(mount(<ResizeHandle {...HANDLE} size={320} />).getAttribute('aria-valuenow')).toBe('320')
    })

    it('is a button on the edge of a collapsed panel, which has no size', () => {
        const onExpand = vi.fn()
        const handle = mount(<ResizeHandle {...HANDLE} onExpand={onExpand} />)
        expect(handle.getAttribute('role')).toBe('button')
        for (const name of ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation'])
            expect(handle.hasAttribute(name)).toBe(false)
        // A pointer's press only starts a drag; a screen reader's press comes with no detail.
        act(() => void handle.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })))
        expect(onExpand).not.toHaveBeenCalled()
        act(() => void handle.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })))
        expect(onExpand).toHaveBeenCalledTimes(1)
    })
})
