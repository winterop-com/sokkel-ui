import type { ReactElement } from 'react'
import { prerenderToNodeStream } from 'react-dom/static'
import { describe, expect, it } from 'vitest'

import type { JsonSchema } from './read'
import {
    colorAlpha,
    initialValue,
    SchemaForm,
    useSchemaForm,
    widgetOf,
    type SchemaFieldRenderer,
    type SchemaFormLayout,
} from './SchemaForm'

const vector: JsonSchema = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 }

describe('widgetOf', () => {
    it('picks a vector for a list of two to four numbers of one length', () => {
        expect(widgetOf(vector, vector)).toBe('vector')
        expect(widgetOf({ ...vector, minItems: 2, maxItems: 2 }, vector)).toBe('vector')
        expect(widgetOf({ ...vector, items: { type: 'integer' }, minItems: 4, maxItems: 4 }, vector)).toBe('vector')
        expect(widgetOf({ ...vector, minItems: 5, maxItems: 5 }, vector)).toBeUndefined()
        expect(widgetOf({ ...vector, maxItems: 4 }, vector)).toBeUndefined()
        expect(widgetOf({ ...vector, items: { type: 'string' } }, vector)).toBeUndefined()
    })

    it('picks a color for a string of format color, and nothing for one with choices', () => {
        expect(widgetOf({ type: 'string', format: 'color' }, {})).toBe('color')
        expect(widgetOf({ type: 'string', format: 'color', enum: ['#ffffff'] }, {})).toBeUndefined()
        expect(widgetOf({ type: 'number', format: 'color' }, {})).toBeUndefined()
    })

    it('picks a slider only when asked, for a number with both bounds', () => {
        const number: JsonSchema = { type: 'number', minimum: 0, maximum: 8 }
        expect(widgetOf(number, number)).toBeUndefined()
        expect(widgetOf({ ...number, 'x-widget': 'slider' }, number)).toBe('slider')
        expect(widgetOf({ type: 'number', minimum: 0, 'x-widget': 'slider' }, number)).toBeUndefined()
    })

    it('picks a reference only when asked, for a string', () => {
        expect(widgetOf({ type: 'string', 'x-widget': 'reference' }, {})).toBe('reference')
        expect(widgetOf({ type: 'number', 'x-widget': 'reference' }, {})).toBeUndefined()
    })

    it('keeps the form’s own control for any other x-widget', () => {
        expect(widgetOf({ ...vector, 'x-widget': 'text' }, vector)).toBeUndefined()
        expect(widgetOf({ type: 'string', format: 'color', 'x-widget': 'reference' }, {})).toBe('reference')
    })
})

describe('colorAlpha', () => {
    it('reads x-alpha first, then whether the pattern takes eight hex digits', () => {
        expect(colorAlpha({ 'x-alpha': true })).toBe(true)
        expect(colorAlpha({ 'x-alpha': false, pattern: '^#[0-9a-f]{8}$' })).toBe(false)
        expect(colorAlpha({ pattern: '^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$' })).toBe(true)
        expect(colorAlpha({ pattern: '^#[0-9a-fA-F]{6}$' })).toBe(false)
        expect(colorAlpha({ pattern: '(' })).toBe(false)
        expect(colorAlpha({})).toBe(false)
    })
})

describe('initialValue', () => {
    it('starts a vector at zero on each axis', () => {
        expect(initialValue({ type: 'object', properties: { at: vector } })).toEqual({ at: [0, 0, 0] })
        expect(initialValue({ type: 'object', properties: { at: { ...vector, 'x-widget': 'text' } } })).toEqual({ at: [] })
    })
})

const light: JsonSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
        position: { ...vector, title: 'Position' },
        beam: {
            type: 'object',
            title: 'Beam light',
            properties: {
                color: { type: 'string', title: 'Color', format: 'color', 'x-alpha': true },
                intensity: { type: 'number', title: 'Intensity', minimum: 0, maximum: 8, 'x-widget': 'slider' },
                cookie: { type: 'string', title: 'Cookie', 'x-widget': 'reference', 'x-accept': 'texture' },
            },
        },
    },
}

function Form({ layout, field }: { layout?: SchemaFormLayout; field?: SchemaFieldRenderer }) {
    const form = useSchemaForm(light, {
        initial: { name: 'Lighthouse', position: [12.4, 0, -3.75], beam: { color: '#ffd166ff', cookie: 'beam_cookie' } },
    })
    return (
        <SchemaForm
            form={form}
            marks={false}
            layout={layout}
            field={field}
            references={[{ id: 'beam_cookie', label: 'Beam cookie', kind: 'texture' }]}
        />
    )
}

/** The markup once every lazy widget has loaded. */
async function drawn(element: ReactElement): Promise<string> {
    const { prelude } = await prerenderToNodeStream(element)
    let html = ''
    for await (const chunk of prelude) html += String(chunk)
    return html
}

describe('SchemaForm widgets', () => {
    it('draws each widget the schema picks', async () => {
        const html = await drawn(<Form />)
        expect(html).toContain('data-slot="vector-field"')
        expect(html).toContain('data-slot="slider-field"')
        expect(html).toContain('data-slot="reference-field"')
        expect(html).toContain('Beam cookie')
        expect(html).toContain('value="#ffd166"')
    })

    it('draws property rows and a component section in the inline layout', async () => {
        const grid = await drawn(<Form />)
        expect(grid).not.toContain('data-slot="property-row"')
        const inline = await drawn(<Form layout="inline" />)
        expect(inline).toContain('data-slot="property-group"')
        expect(inline.match(/data-slot="property-row"/g)?.length).toBe(5)
        expect(inline).toContain('data-slot="component-section"')
    })

    it('lets the field renderer override a widget', async () => {
        const html = await drawn(
            <Form layout="inline" field={({ path }) => (path.join('.') === 'beam.color' ? <output>custom</output> : undefined)} />,
        )
        expect(html).toContain('<output>custom</output>')
        expect(html).not.toContain('#ffd166')
    })
})
