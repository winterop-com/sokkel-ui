// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'

import { nameCanvas } from './MapView.shared'

/** A canvas as the engine makes it, with the English name of the engine. */
function canvas(tabIndex: number): HTMLCanvasElement {
    const made = document.createElement('canvas')
    made.tabIndex = tabIndex
    made.setAttribute('aria-label', 'Map')
    made.setAttribute('role', 'region')
    return made
}

describe('the canvas of a map', () => {
    it('has the name of the map, and takes the keys', () => {
        const drawn = canvas(0)
        nameCanvas(drawn, 'Moorings')
        expect(drawn.getAttribute('aria-label')).toBe('Moorings')
        expect(drawn.getAttribute('role')).toBe('application')
    })

    it('is an image where the map takes no keys', () => {
        const drawn = canvas(-1)
        nameCanvas(drawn, 'Moorings')
        expect(drawn.getAttribute('aria-label')).toBe('Moorings')
        expect(drawn.getAttribute('role')).toBe('img')
    })
})
