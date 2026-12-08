import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ReferenceField, acceptsReference, referenceOf } from './ReferenceField'

const COOKIE = { id: 'beam-cookie', label: 'beam_cookie', kind: 'texture' }

describe('referenceOf', () => {
    it('reads the row a listing or an asset grid drags, named by its name', () => {
        const drag = { kind: 'asset', label: 'Trawler', value: { row: { id: 'trawler', name: 'Trawler', kind: 'prefab' } } }
        expect(referenceOf(drag)).toEqual({ id: 'trawler', label: 'Trawler', kind: 'prefab' })
    })

    it('reads a value that is the reference itself, and falls back to the drag for its name and kind', () => {
        expect(referenceOf({ kind: 'texture', label: 'beam_cookie', value: { id: 7 } })).toEqual({
            id: '7',
            label: 'beam_cookie',
            kind: 'texture',
        })
        expect(referenceOf({ kind: 'asset', label: 'x', value: COOKIE })).toEqual(COOKIE)
    })

    it('takes nothing from a drag without an id', () => {
        expect(referenceOf({ kind: 'asset', label: 'x' })).toBeNull()
        expect(referenceOf({ kind: 'asset', label: 'x', value: 'beam' })).toBeNull()
        expect(referenceOf({ kind: 'asset', label: 'x', value: { row: { name: 'beam' } } })).toBeNull()
    })
})

describe('acceptsReference', () => {
    it('takes every kind without accept, and only the kinds named with it', () => {
        expect(acceptsReference(COOKIE, undefined)).toBe(true)
        expect(acceptsReference(COOKIE, ['texture', 'audio'])).toBe(true)
        expect(acceptsReference(COOKIE, ['audio'])).toBe(false)
        expect(acceptsReference({ id: 'a', label: 'a' }, ['audio'])).toBe(false)
    })
})

describe('ReferenceField', () => {
    it('says None while it points at nothing, without a clear button', () => {
        const html = renderToStaticMarkup(<ReferenceField />)
        expect(html).toContain('None')
        expect(html).toContain('aria-label="Pick"')
        expect(html).not.toContain('aria-label="Clear"')
    })

    it('names what it points at, with a clear button', () => {
        const html = renderToStaticMarkup(<ReferenceField defaultValue={COOKIE} />)
        expect(html).toContain('beam_cookie')
        expect(html).toContain('aria-label="Clear"')
    })
})
