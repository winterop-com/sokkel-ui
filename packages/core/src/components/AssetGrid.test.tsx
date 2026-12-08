import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AssetGrid, gridStep, type AssetItem } from './AssetGrid'

const ITEMS: AssetItem[] = [
    { id: 'pier', name: 'Pier scene', kind: 'scene' },
    { id: 'planks', name: 'Planks', kind: 'material' },
    { id: 'foghorn', name: 'foghorn', kind: 'audio' },
    { id: 'beam', name: 'beam.lua', kind: 'script' },
]

describe('gridStep', () => {
    it('moves a tile with Left and Right and a row with Up and Down', () => {
        expect(gridStep('ArrowRight', 1, 10, 4)).toBe(2)
        expect(gridStep('ArrowLeft', 1, 10, 4)).toBe(0)
        expect(gridStep('ArrowDown', 1, 10, 4)).toBe(5)
        expect(gridStep('ArrowUp', 5, 10, 4)).toBe(1)
    })

    it('stays at an edge, and takes Home and End to the ends', () => {
        expect(gridStep('ArrowLeft', 0, 10, 4)).toBe(0)
        expect(gridStep('ArrowRight', 9, 10, 4)).toBe(9)
        expect(gridStep('ArrowDown', 7, 10, 4)).toBe(7)
        expect(gridStep('ArrowUp', 2, 10, 4)).toBe(2)
        expect(gridStep('Home', 6, 10, 4)).toBe(0)
        expect(gridStep('End', 2, 10, 4)).toBe(9)
    })

    it('says nothing for another key', () => {
        expect(gridStep('Enter', 2, 10, 4)).toBeUndefined()
    })
})

describe('AssetGrid', () => {
    it('draws a tile for each asset, the chosen marked, and one tab stop', () => {
        const html = renderToStaticMarkup(<AssetGrid label="Harbor" items={ITEMS} defaultSelected={['foghorn']} />)
        expect(html).toContain('role="listbox"')
        expect(html.match(/role="option"/g)).toHaveLength(4)
        expect(html.match(/aria-selected="true"/g)).toHaveLength(1)
        expect(html.match(/tabindex="0"/g)).toHaveLength(1)
        expect(html).toMatch(/aria-selected="true" tabindex="0" data-id="foghorn"/)
    })

    it('draws the view switch only given its handler or default, its options named by their words', () => {
        expect(renderToStaticMarkup(<AssetGrid label="Harbor" items={ITEMS} />)).not.toContain('data-slot="asset-bar"')
        const html = renderToStaticMarkup(<AssetGrid label="Harbor" items={ITEMS} defaultView="grid" />)
        expect(html).toContain('aria-label="Grid"')
        expect(html).toContain('aria-label="List"')
    })

    it('says it is empty with no assets', () => {
        expect(renderToStaticMarkup(<AssetGrid label="Harbor" items={[]} />)).toContain('Nothing here.')
    })
})
