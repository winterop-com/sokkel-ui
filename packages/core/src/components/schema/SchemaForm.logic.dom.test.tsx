// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { JsonSchema } from './read'
import { loadSchemaChecks, SchemaForm, useSchemaForm, type SchemaFormState, type ServerIssue } from './SchemaForm'
import { Popover, PopoverTrigger } from '../ui/popover'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const JOB: JsonSchema = {
    type: 'object',
    required: ['name', 'retries'],
    properties: {
        name: { type: 'string', title: 'Name', minLength: 3 },
        retries: { type: 'integer', title: 'Retries', minimum: 0, maximum: 5, default: 3 },
        timeout: { type: 'integer', title: 'Timeout', default: 30 },
        steps: { type: 'array', title: 'Steps', items: { type: 'string' } },
    },
}

let root: Root | undefined
let host: HTMLElement | undefined
let state: SchemaFormState | undefined

beforeAll(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    // Base UI's popover, which a page fetches after its first paint, is here before a test draws, so
    // it does not arrive after a test has ended.
    const warm = document.createElement('div')
    const warmRoot = createRoot(warm)
    await act(async () => {
        warmRoot.render(
            <Popover>
                <PopoverTrigger>harbor</PopoverTrigger>
            </Popover>,
        )
        await import('../ui/popover-engine')
        await new Promise((done) => setTimeout(done, 30))
    })
    act(() => warmRoot.unmount())
    await loadSchemaChecks()
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
    state = undefined
})

function Form({ options }: { options: Parameters<typeof useSchemaForm>[1] }) {
    const form = useSchemaForm(JOB, options)
    state = form
    return <SchemaForm form={form} marks={false} />
}

function mount(options: Parameters<typeof useSchemaForm>[1] = {}) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(<Form options={options} />))
    return host
}

/** The form's state as last drawn. */
const form = (): SchemaFormState => {
    if (state === undefined) throw new Error('no form drawn')
    return state
}

/** Types into an input the way a person does, through the setter React listens behind. */
function type(input: HTMLInputElement, text: string) {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')?.set
    act(() => {
        setter?.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
}

/** Leaves a field, as Tab away from it does. */
function leave(input: HTMLElement) {
    act(() => {
        input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
        input.dispatchEvent(new FocusEvent('blur'))
    })
}

const control = (path: (string | number)[]) => document.getElementById(form().id(path)) as HTMLInputElement
const button = (label: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('button')].find(
        (found) => found.getAttribute('aria-label') === label || found.textContent?.trim() === label,
    )

function submit(): boolean {
    let ok = false
    act(() => {
        ok = form().submit()
    })
    return ok
}

describe('a schema form’s value', () => {
    it('starts with the required defaults and leaves an optional one unset, shown as what applies', () => {
        mount()
        expect(form().value).toEqual({ retries: 3, steps: [] })
        expect(control(['timeout']).value).toBe('')
        expect(control(['timeout']).placeholder).toContain('30')
    })

    it('takes what is typed into each field, a number field giving a number', () => {
        const onChange = vi.fn()
        mount({ onValueChange: onChange })
        type(control(['name']), 'nightly-export')
        type(control(['timeout']), '45')
        expect(form().value).toEqual({ name: 'nightly-export', retries: 3, timeout: 45, steps: [] })
        expect(onChange).toHaveBeenLastCalledWith({ name: 'nightly-export', retries: 3, timeout: 45, steps: [] })
    })

    it('starts from the initial value given', () => {
        mount({ initial: { name: 'sync-inventory', retries: 1, steps: ['fetch'] } })
        expect(control(['name']).value).toBe('sync-inventory')
        expect(control(['steps', 0]).value).toBe('fetch')
    })
})

describe('a schema form’s submit', () => {
    it('refuses a missing required field, showing the issue only once submitted, and focuses it', () => {
        mount()
        expect(form().blocking).toBe(true)
        expect(form().shown(['name'])).toEqual([])
        expect(form().count.critical).toBe(0)
        expect(submit()).toBe(false)
        expect(form().shown(['name'])).toHaveLength(1)
        expect(form().count.critical).toBe(1)
        expect(document.activeElement).toBe(control(['name']))
    })

    it('shows a field’s issue once it is left with a value, and drops it the moment it is put right', () => {
        mount()
        type(control(['name']), 'ab')
        expect(form().shown(['name'])).toEqual([])
        leave(control(['name']))
        expect(form().shown(['name'])[0]?.tone).toBe('critical')
        type(control(['name']), 'abc')
        expect(form().shown(['name'])).toEqual([])
    })

    it('passes once every issue is put right', () => {
        mount()
        type(control(['name']), 'nightly-export')
        type(control(['retries']), '9')
        expect(submit()).toBe(false)
        expect(form().list.map((entry) => entry.label)).toEqual(['Retries'])
        type(control(['retries']), '5')
        expect(form().blocking).toBe(false)
        expect(submit()).toBe(true)
        expect(form().value).toEqual({ name: 'nightly-export', retries: 5, steps: [] })
    })

    it('offers a fix that puts the value right, where the check knows one', () => {
        mount({ initial: { name: 'nightly-export', retries: 9 } })
        submit()
        const fix = form().shown(['retries'])[0]?.actions?.[0]
        expect(fix?.label).toBe('Use 5')
        act(() => fix?.onClick())
        expect(form().value).toMatchObject({ retries: 5 })
        expect(submit()).toBe(true)
    })

    it('shows what the server refused at its field until that field is changed', () => {
        const issues: ServerIssue[] = [{ path: ['name'], text: 'A job with this name exists.' }]
        mount({ initial: { name: 'nightly-export', retries: 1 }, issues })
        expect(
            form()
                .shown(['name'])
                .map((issue) => issue.text),
        ).toEqual(['A job with this name exists.'])
        type(control(['name']), 'nightly-export-2')
        expect(form().shown(['name'])).toEqual([])
    })
})

describe('a schema form’s list', () => {
    it('adds a blank item, and gives it back in the value once filled', () => {
        mount()
        act(() => button('Add')?.click())
        expect(form().value).toMatchObject({ steps: [''] })
        type(control(['steps', 0]), 'fetch')
        act(() => button('Add')?.click())
        type(control(['steps', 1]), 'upload')
        expect(form().value).toMatchObject({ steps: ['fetch', 'upload'] })
    })

    it('removes an item, the items after it moving up with what was typed in them', () => {
        mount({ initial: { name: 'nightly-export', retries: 1, steps: ['fetch', 'transform', 'upload'] } })
        act(() => button('Remove: Item 1')?.click())
        expect(form().value).toMatchObject({ steps: ['transform', 'upload'] })
        expect(control(['steps', 0]).value).toBe('transform')
        expect(control(['steps', 1]).value).toBe('upload')
    })

    it('moves an item up and down, never the first up nor the last down', () => {
        mount({ initial: { name: 'nightly-export', retries: 1, steps: ['fetch', 'transform', 'upload'] } })
        act(() => button('Move up: Item 1')?.click())
        expect(form().value).toMatchObject({ steps: ['fetch', 'transform', 'upload'] })
        act(() => button('Move down: Item 1')?.click())
        expect(form().value).toMatchObject({ steps: ['transform', 'fetch', 'upload'] })
        act(() => button('Move up: Item 3')?.click())
        expect(form().value).toMatchObject({ steps: ['transform', 'upload', 'fetch'] })
        act(() => button('Move down: Item 3')?.click())
        expect(form().value).toMatchObject({ steps: ['transform', 'upload', 'fetch'] })
    })

    it('carries an item’s issue with it as an item before it is removed', () => {
        mount({
            initial: { name: 'nightly-export', retries: 1, steps: ['fetch', 'upload'] },
            issues: [{ path: ['steps', 1], text: 'No such step.' }],
        })
        expect(
            form()
                .shown(['steps', 1])
                .map((issue) => issue.text),
        ).toEqual(['No such step.'])
        act(() => button('Remove: Item 1')?.click())
        expect(
            form()
                .shown(['steps', 0])
                .map((issue) => issue.text),
        ).toEqual(['No such step.'])
        expect(form().shown(['steps', 1])).toEqual([])
    })
})
