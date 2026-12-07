// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { overlaysOpen } from '../lib/overlay'
import { useOverlay, type OverlayOptions } from './use-overlay'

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

function Drawer({ open, name = 'Drawer', ...options }: OverlayOptions & { open: boolean; name?: string }) {
    const ref = useOverlay<HTMLDivElement>(open, options)
    return open ? (
        <div ref={ref} aria-label={name}>
            <button type="button">Inside {name}</button>
        </div>
    ) : null
}

function Page(props: { open: boolean; inner?: boolean } & OverlayOptions) {
    const { inner = false, ...drawer } = props
    return (
        <>
            <button type="button">Opener</button>
            <Drawer {...drawer} />
            <Drawer open={inner} name="Inner" />
        </>
    )
}

function draw(props: Parameters<typeof Page>[0]) {
    if (root === undefined) {
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
    }
    const made = root
    act(() => made.render(<Page {...props} />))
}

const opener = () => [...document.querySelectorAll('button')].find((button) => button.textContent === 'Opener') as HTMLButtonElement
const escape = (target: EventTarget = document.activeElement ?? document.body) =>
    act(() => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })

describe('useOverlay', () => {
    it('takes the focus, makes the page behind it inert, and gives both back on closing', () => {
        draw({ open: false })
        opener().focus()
        draw({ open: true })
        const drawer = document.querySelector('[aria-label="Drawer"]') as HTMLElement
        expect(document.activeElement).toBe(drawer)
        expect(opener().inert).toBe(true)
        expect(overlaysOpen()).toBe(true)
        draw({ open: false })
        expect(opener().inert).toBe(false)
        expect(document.activeElement).toBe(opener())
        expect(overlaysOpen()).toBe(false)
    })

    it('leaves the focus and the page alone when told not to restore or make it inert', () => {
        draw({ open: false })
        opener().focus()
        draw({ open: true, inert: false, restoreFocus: false })
        expect(opener().inert).toBe(false)
        draw({ open: false, inert: false, restoreFocus: false })
        expect(document.activeElement).not.toBe(opener())
    })

    it('calls onClose on Escape, and only for the overlay on top', () => {
        const onClose = vi.fn()
        draw({ open: true, onClose })
        draw({ open: true, onClose, inner: true })
        escape()
        expect(onClose).not.toHaveBeenCalled()
        draw({ open: true, onClose, inner: false })
        escape()
        expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('leaves an Escape already taken, or one from outside the overlay, alone', () => {
        const onClose = vi.fn()
        draw({ open: true, onClose, inert: false })
        const taken = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
        taken.preventDefault()
        act(() => {
            document.dispatchEvent(taken)
        })
        escape(opener())
        expect(onClose).not.toHaveBeenCalled()
    })
})
