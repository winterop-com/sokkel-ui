// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { SceneCanvas, type SceneCanvasProps, type SceneObject } from './SceneCanvas'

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

const OBJECTS: SceneObject[] = [
    { id: 'lighthouse', name: 'Lighthouse', kind: 'cylinder' },
    { id: 'pier', name: 'Pier', kind: 'box' },
    { id: 'buoy', name: 'Buoy', kind: 'sphere' },
]

function canvas(props: Partial<SceneCanvasProps>): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(<SceneCanvas objects={OBJECTS} {...props} />))
    return host.querySelector('[role="application"]') as HTMLElement
}

function key(target: Element, init: KeyboardEventInit) {
    act(() => target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })))
}

describe('SceneCanvas from the keyboard', () => {
    it('is one tab stop whose arrows pick the objects in turn, wrapping, and say each name politely', () => {
        const heard: (string | null)[] = []
        const viewport = canvas({ onSelectedChange: (id) => heard.push(id) })
        expect(viewport.tabIndex).toBe(0)
        key(viewport, { key: 'ArrowRight' })
        key(viewport, { key: 'ArrowDown' })
        key(viewport, { key: 'ArrowRight' })
        key(viewport, { key: 'ArrowRight' })
        key(viewport, { key: 'ArrowUp' })
        expect(heard).toEqual(['lighthouse', 'pier', 'buoy', 'lighthouse', 'buoy'])
        const live = viewport.querySelector('[aria-live="polite"]')
        expect(live?.textContent).toBe('Buoy')
    })

    it('starts from the held selection and goes back to the last with nothing selected', () => {
        const heard: (string | null)[] = []
        key(canvas({ selected: 'pier', onSelectedChange: (id) => heard.push(id) }), { key: 'ArrowLeft' })
        act(() => root?.unmount())
        key(canvas({ selected: null, onSelectedChange: (id) => heard.push(id) }), { key: 'ArrowLeft' })
        expect(heard).toEqual(['lighthouse', 'buoy'])
    })

    it('hands the selected object to onInspect on Enter, and nothing without a selection', () => {
        const inspected: string[] = []
        const viewport = canvas({ defaultSelected: null, onInspect: (id) => inspected.push(id) })
        key(viewport, { key: 'Enter' })
        expect(inspected).toEqual([])
        key(viewport, { key: 'ArrowRight' })
        key(viewport, { key: 'Enter' })
        expect(inspected).toEqual(['lighthouse'])
    })

    it('leaves the arrows alone while a modifier is held', () => {
        const heard: (string | null)[] = []
        const viewport = canvas({ onSelectedChange: (id) => heard.push(id) })
        key(viewport, { key: 'ArrowRight', altKey: true })
        expect(heard).toEqual([])
    })
})
