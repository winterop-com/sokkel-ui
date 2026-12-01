// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { ImageAnnotations, type ImageRect } from './ImageAnnotations'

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

/** The picture drawn 400 by 200 pixels at the page's corner, hearing what is drawn on it. */
function mount(onDraw: (rect: ImageRect) => void): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(<ImageAnnotations src="data:," alt="A harbor" boxes={[]} onDraw={onDraw} />))
    const frame = host.firstElementChild as HTMLElement
    frame.getBoundingClientRect = () => ({
        left: 0,
        top: 0,
        width: 400,
        height: 200,
        right: 400,
        bottom: 200,
        x: 0,
        y: 0,
        toJSON: () => ({}),
    })
    frame.setPointerCapture = () => undefined
    return frame
}

function pointer(target: HTMLElement, type: string, clientX: number, clientY: number) {
    act(() => {
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, clientX, clientY }))
    })
}

describe('drawing a box on a picture', () => {
    it('hears the rectangle a drag spans, in shares of the picture, whichever way it ran', () => {
        const onDraw = vi.fn()
        const frame = mount(onDraw)
        pointer(frame, 'pointerdown', 300, 150)
        pointer(frame, 'pointermove', 200, 100)
        expect(frame.querySelector('[data-slot="image-annotations-draft"]')).not.toBeNull()
        pointer(frame, 'pointermove', 100, 50)
        pointer(frame, 'pointerup', 100, 50)
        expect(onDraw).toHaveBeenCalledWith({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 })
        expect(frame.querySelector('[data-slot="image-annotations-draft"]')).toBeNull()
    })

    it('draws nothing from a press or a drag too small to see', () => {
        const onDraw = vi.fn()
        const frame = mount(onDraw)
        pointer(frame, 'pointerdown', 100, 100)
        pointer(frame, 'pointerup', 103, 140)
        expect(onDraw).not.toHaveBeenCalled()
    })

    it('drops the box being drawn on Escape', () => {
        const onDraw = vi.fn()
        const frame = mount(onDraw)
        pointer(frame, 'pointerdown', 10, 10)
        pointer(frame, 'pointermove', 200, 100)
        act(() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        })
        expect(frame.querySelector('[data-slot="image-annotations-draft"]')).toBeNull()
        pointer(frame, 'pointerup', 200, 100)
        expect(onDraw).not.toHaveBeenCalled()
    })

    it('tells a screen reader the picture draws', () => {
        const frame = mount(() => undefined)
        const hint = document.getElementById(frame.getAttribute('aria-describedby') ?? '')
        expect(hint?.textContent).toBe('Drag on the picture to draw a box.')
    })
})
