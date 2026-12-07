// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { usePanelSize } from './use-panel-size'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

type Options = Parameters<typeof usePanelSize>[0]

let root: Root | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    root = undefined
})

function panel(options: Partial<Options>) {
    const given: Options = { size: undefined, onSizeChange: undefined, rest: 240, fallback: 200, min: 160, max: 480, ...options }
    const seen = { current: undefined as unknown as ReturnType<typeof usePanelSize> }
    function Probe(props: Options) {
        seen.current = usePanelSize(props)
        return null
    }
    const made = createRoot(document.createElement('div'))
    root = made
    act(() => made.render(<Probe {...given} />))
    return { seen, redraw: (next: Partial<Options>) => act(() => made.render(<Probe {...given} {...next} />)) }
}

describe('usePanelSize', () => {
    it('holds its own size from rest until a drag, and goes back to rest on reset', () => {
        const onSizeChange = vi.fn()
        const { seen } = panel({ onSizeChange })
        expect(seen.current.size).toBe(240)
        act(() => seen.current.set(320))
        expect(seen.current.size).toBe(320)
        expect(onSizeChange).toHaveBeenLastCalledWith(320)
        act(() => seen.current.reset())
        expect(seen.current.size).toBe(240)
        expect(onSizeChange).toHaveBeenLastCalledWith(240)
    })

    it('rests at a CSS length with no size in pixels until it is dragged, and says nothing on reset', () => {
        const onSizeChange = vi.fn()
        const { seen } = panel({ rest: '30%', onSizeChange })
        expect(seen.current.size).toBeUndefined()
        expect(seen.current.style).toBe('30%')
        act(() => seen.current.set(300))
        expect(seen.current.style).toBe(300)
        onSizeChange.mockClear()
        act(() => seen.current.reset())
        expect(seen.current.style).toBe('30%')
        expect(onSizeChange).not.toHaveBeenCalled()
    })

    it('held from outside, keeps the size given and only asks for changes', () => {
        const onSizeChange = vi.fn()
        const { seen, redraw } = panel({ size: 300, onSizeChange })
        act(() => seen.current.set(360))
        expect(seen.current.size).toBe(300)
        expect(onSizeChange).toHaveBeenLastCalledWith(360)
        redraw({ size: 360, onSizeChange })
        expect(seen.current.size).toBe(360)
    })

    it('held from outside, resets to rest clamped, or to the fallback where rest is a CSS length', () => {
        const onSizeChange = vi.fn()
        const { seen, redraw } = panel({ size: 300, onSizeChange, rest: 900 })
        act(() => seen.current.reset())
        expect(onSizeChange).toHaveBeenLastCalledWith(480)
        redraw({ size: 300, onSizeChange, rest: '30%' })
        act(() => seen.current.reset())
        expect(onSizeChange).toHaveBeenLastCalledWith(200)
    })

    it('cannot be dragged when held without a handler', () => {
        expect(panel({ size: 300 }).seen.current.changeable).toBe(false)
        expect(panel({}).seen.current.changeable).toBe(true)
    })
})
