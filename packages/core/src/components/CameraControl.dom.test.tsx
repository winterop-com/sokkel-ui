// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { CameraControl, type CameraMove } from './CameraControl'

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

function draw(node: React.ReactNode): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
    return host
}

function press(target: Element | null, key: string, type: 'keydown' | 'keyup' = 'keydown', init: KeyboardEventInit = {}) {
    act(() => target?.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, ...init })))
}

const said = (moves: (CameraMove | null)[]) => moves.map((move) => (move === null ? 'stop' : `${String(move.pan)} ${String(move.tilt)}`))

describe('CameraControl', () => {
    it('turns on the diagonal while two arrows are held, and stops when both are let go', () => {
        const told: (CameraMove | null)[] = []
        const box = draw(<CameraControl onMove={(move) => told.push(move)} />)
        const pad = box.querySelector('[data-slot="camera-pad"]')
        press(pad, 'ArrowUp')
        press(pad, 'ArrowLeft')
        press(pad, 'ArrowLeft', 'keydown', { repeat: true })
        press(pad, 'ArrowLeft', 'keyup')
        press(pad, 'ArrowUp', 'keyup')
        expect(said(told)).toEqual(['0 -1', '-1 -1', '0 -1', 'stop'])
    })

    it('cancels opposite arrows, and lets go of every arrow when the pad loses focus', () => {
        const told: (CameraMove | null)[] = []
        const box = draw(<CameraControl onMove={(move) => told.push(move)} />)
        const pad = box.querySelector<HTMLElement>('[data-slot="camera-pad"]')
        press(pad, 'ArrowLeft')
        press(pad, 'ArrowRight')
        press(pad, 'ArrowDown')
        act(() => pad?.dispatchEvent(new FocusEvent('focusout', { bubbles: true })))
        expect(said(told)).toEqual(['-1 0', 'stop', '0 1', 'stop'])
    })

    it('sends the camera home on Home', () => {
        let homed = 0
        const box = draw(<CameraControl onMove={() => undefined} onHome={() => (homed += 1)} />)
        press(box.querySelector('[data-slot="camera-pad"]'), 'Home')
        expect(homed).toBe(1)
    })

    it('zooms while Enter or Space is held on a zoom button', () => {
        const told: number[] = []
        const box = draw(<CameraControl onMove={() => undefined} onZoom={(step) => told.push(step)} />)
        const zoomIn = box.querySelector('button[aria-label="Zoom in"]')
        const zoomOut = box.querySelector('button[aria-label="Zoom out"]')
        press(zoomIn, 'Enter')
        press(zoomIn, 'Enter', 'keydown', { repeat: true })
        press(zoomIn, 'Enter', 'keyup')
        press(zoomOut, ' ')
        press(zoomOut, ' ', 'keyup')
        expect(told).toEqual([1, 0, -1, 0])
    })

    it('takes no keys while disabled', () => {
        const told: unknown[] = []
        const box = draw(<CameraControl disabled onMove={(move) => told.push(move)} onZoom={(step) => told.push(step)} />)
        press(box.querySelector('[data-slot="camera-pad"]'), 'ArrowUp')
        press(box.querySelector('button[aria-label="Zoom in"]'), 'Enter')
        expect(told).toEqual([])
    })
})
