// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { NumberField } from './NumberField'
import { PropertyRow } from './PropertyRow'
import { VectorField } from './VectorField'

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

function draw(element: React.ReactElement): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
    return host
}

/** A drag across `handle` from 100 to each x in turn, Shift held with `fine`. */
function drag(handle: Element, moves: number[], fine = false) {
    const at = (type: string, clientX: number) =>
        new PointerEvent(type, { bubbles: true, button: 0, isPrimary: true, pointerId: 1, clientX, shiftKey: fine })
    act(() => {
        handle.dispatchEvent(at('pointerdown', 100))
    })
    for (const x of moves)
        act(() => {
            handle.dispatchEvent(at('pointermove', x))
        })
    act(() => {
        handle.dispatchEvent(at('pointerup', moves.at(-1) ?? 100))
    })
}

describe('scrubbing', () => {
    it("moves a number field's value a step a pixel from its label, within the bounds", () => {
        const told: (number | null)[] = []
        const box = draw(
            <NumberField
                id="range"
                label="Range"
                scrub
                min={0}
                max={150}
                step={2}
                defaultValue={140}
                onValueChange={(value) => told.push(value)}
            />,
        )
        const label = box.querySelector('label[data-scrub]')
        expect(label).not.toBeNull()
        drag(label as Element, [101, 104, 110])
        expect(told).toEqual([148, 150])
        expect(box.querySelector('input')?.value).toBe('150')
    })

    it('takes a tenth of a step with Shift', () => {
        const told: (number | null)[] = []
        const box = draw(
            <NumberField id="angle" label="Angle" scrub step={0.5} defaultValue={30} onValueChange={(value) => told.push(value)} />,
        )
        drag(box.querySelector('label[data-scrub]') as Element, [104], true)
        expect(told).toEqual([30.2])
    })

    it("hands a bare field's handle to its property row's label", () => {
        const told: (number | null)[] = []
        const box = draw(
            <PropertyRow label="Range" htmlFor="range">
                <NumberField id="range" label="Range" bare scrub defaultValue={10} onValueChange={(value) => told.push(value)} />
            </PropertyRow>,
        )
        const label = box.querySelector('[data-slot="property-row"] > label')
        expect(label?.hasAttribute('data-scrub')).toBe(true)
        drag(label as Element, [95])
        expect(told).toEqual([5])
    })

    it('scrubs one axis of a vector from its tag', () => {
        const told: number[][] = []
        const box = draw(
            <VectorField id="position" label="Position" step={1} defaultValue={[1, 2, 3]} onValueChange={(value) => told.push(value)} />,
        )
        drag(box.querySelector('[data-axis="y"]') as Element, [105])
        expect(told.at(-1)).toEqual([1, 7, 3])
        expect([...box.querySelectorAll('input')].map((input) => input.value)).toEqual(['1', '7', '3'])
    })
})

describe('VectorField', () => {
    it('draws an input for each axis, named by the vector and the axis', () => {
        const box = draw(<VectorField id="offset" label="Offset" axes="xy" />)
        expect([...box.querySelectorAll('input')].map((input) => [input.id, input.getAttribute('aria-label')])).toEqual([
            ['offset', 'Offset X'],
            ['offset-y', 'Offset Y'],
        ])
    })
})
