// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { DataTable, type DataColumn, type DataTableProps } from './DataTable'
import { tableEditing } from './table-editing'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

interface Job {
    id: string
    retries: number
}

// A box 400 tall and 1000 wide, rows 40 tall: happy-dom lays nothing out.
const LAYOUT = [
    ['clientHeight', 400],
    ['clientWidth', 1000],
    ['offsetHeight', 40],
    ['offsetWidth', 1000],
] as const
const before = new Map<string, PropertyDescriptor | undefined>()

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    for (const [name, value] of LAYOUT) {
        before.set(name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name))
        Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get: () => value })
    }
})

afterAll(() => {
    for (const [name, descriptor] of before) {
        if (descriptor !== undefined) Object.defineProperty(HTMLElement.prototype, name, descriptor)
    }
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

/** Lets promises answer, timers run and the effects they set off finish. */
async function settle() {
    for (let round = 0; round < 4; round++) await act(async () => new Promise((done) => setTimeout(done, 10)))
}

async function mount(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    await act(async () => made.render(element))
    await settle()
    return host
}

const columns: DataColumn<Job>[] = [
    { id: 'name', header: 'Name', width: '1fr', sortValue: (job) => job.id, cell: (job) => job.id },
    { id: 'retries', header: 'Retries', width: '8rem', cell: (job) => job.retries },
]
const job = (id: string): Job => ({ id, retries: 3 })
const jobs: Job[] = [job('nightly-export'), job('sync-inventory'), job('rebuild-index')]
const many = Array.from({ length: 300 }, (_, index) => job(`job-${String(index)}`))

function table(more: Partial<DataTableProps<Job>> = {}) {
    return (
        <div style={{ height: 400, overflow: 'auto' }}>
            <DataTable columns={columns} rows={jobs} rowKey={(row) => row.id} {...more} />
        </div>
    )
}

const gridOf = (at: HTMLElement) => at.querySelector<HTMLElement>('[role="grid"]') as HTMLElement
/** The element that the grid names to a screen reader as the one the keys are on. */
const named = (at: HTMLElement) => {
    const id = gridOf(at).getAttribute('aria-activedescendant')
    return id === null ? null : document.getElementById(id)
}

async function key(target: Element, name: string) {
    await act(async () => void target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })))
    await settle()
}

/** Puts the focus on the table, which makes its first row the active one. */
async function focusGrid(at: HTMLElement) {
    await act(async () => gridOf(at).focus())
    await settle()
    return gridOf(at)
}

async function scrollTo(at: HTMLElement, top: number) {
    const scroller = (at.querySelector('[data-row]') as HTMLElement).closest('.overflow-auto') as HTMLElement
    await act(async () => {
        scroller.scrollTop = top
        scroller.dispatchEvent(new Event('scroll'))
    })
    await settle()
}

describe('the name of the table', () => {
    it('is the label, on the grid', async () => {
        const at = await mount(table({ label: 'Jobs' }))
        expect(gridOf(at).getAttribute('aria-label')).toBe('Jobs')
    })

    it('is not there without a label', async () => {
        const at = await mount(table())
        expect(gridOf(at).hasAttribute('aria-label')).toBe(false)
    })
})

describe('the active row for a screen reader', () => {
    it('is named by the grid, which keeps the focus, each time that it moves', async () => {
        const at = await mount(table())
        expect(gridOf(at).hasAttribute('aria-activedescendant')).toBe(false)
        const grid = await focusGrid(at)
        expect(named(at)?.dataset.row).toBe('nightly-export')
        expect(named(at)?.getAttribute('role')).toBe('row')
        expect(grid.contains(named(at))).toBe(true)
        await key(grid, 'ArrowDown')
        expect(named(at)?.dataset.row).toBe('sync-inventory')
        await key(grid, 'End')
        expect(named(at)?.dataset.row).toBe('rebuild-index')
        expect(named(at)?.hasAttribute('data-active')).toBe(true)
        expect(document.activeElement).toBe(grid)
    })

    it('has an id on each drawn row, each one different and without a space', async () => {
        const spaced = [job('nightly export'), job('nightly%20export'), job('nightly\texport')]
        const at = await mount(table({ rows: spaced }))
        const ids = [...at.querySelectorAll('[data-row]')].map((row) => row.id)
        expect(ids).toHaveLength(3)
        expect(new Set(ids).size).toBe(3)
        for (const id of ids) expect(id).toMatch(/^\S+$/)
        const grid = await focusGrid(at)
        expect(named(at)?.dataset.row).toBe('nightly export')
        await key(grid, 'ArrowDown')
        expect(named(at)?.dataset.row).toBe('nightly%20export')
    })

    it('gives each of two tables its own ids for the same rows', async () => {
        const at = await mount(
            <>
                {table()}
                {table()}
            </>,
        )
        const ids = [...at.querySelectorAll('[data-row]')].map((row) => row.id)
        expect(ids).toHaveLength(6)
        expect(new Set(ids).size).toBe(6)
    })

    it('is not named while it is not drawn, and is named again when it is', async () => {
        const at = await mount(table({ rows: many }))
        await focusGrid(at)
        expect(named(at)?.dataset.row).toBe('job-0')
        await scrollTo(at, 6000)
        expect(at.querySelector('[data-row="job-0"]')).toBeNull()
        expect(gridOf(at).hasAttribute('aria-activedescendant')).toBe(false)
        await scrollTo(at, 0)
        expect(named(at)?.dataset.row).toBe('job-0')
    })

    it('is not named while the keys are in the head row', async () => {
        const at = await mount(table())
        const grid = await focusGrid(at)
        await key(grid, 'ArrowUp')
        expect((document.activeElement as HTMLElement).closest('[role="columnheader"]')).not.toBeNull()
        expect(grid.hasAttribute('aria-activedescendant')).toBe(false)
        await key(document.activeElement as Element, 'ArrowDown')
        expect(named(at)?.dataset.row).toBe('nightly-export')
    })

    it('is a card in the grid view', async () => {
        const at = await mount(table({ card: (row) => <span>{row.id}</span>, defaultView: 'grid' }))
        const grid = await focusGrid(at)
        expect(named(at)?.className).toContain('group/card')
        expect(named(at)?.dataset.row).toBe('nightly-export')
        await key(grid, 'ArrowRight')
        expect(named(at)?.dataset.row).toBe('sync-inventory')
    })
})

describe('the active row for a screen reader, with the rows stacked', () => {
    // A box 300 wide, narrower than the columns, stacks the rows.
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    beforeEach(() => Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 300 }))
    afterEach(() => {
        if (width !== undefined) Object.defineProperty(HTMLElement.prototype, 'clientWidth', width)
    })

    it('is a stacked card', async () => {
        const wide: DataColumn<Job>[] = [...columns, { id: 'host', header: 'Host', width: '24rem', cell: () => 'example.org' }]
        const at = await mount(table({ columns: wide }))
        const grid = await focusGrid(at)
        expect(named(at)?.className).toContain('group/card')
        await key(grid, 'ArrowDown')
        expect(named(at)?.dataset.row).toBe('sync-inventory')
    })
})

describe('the active cell for a screen reader, in a table that edits', () => {
    const editable: DataColumn<Job>[] = [
        columns[0],
        { ...columns[1], edit: { editor: 'number', value: (row) => row.retries, save: () => undefined } },
        { id: 'limit', header: 'Limit', width: '8rem', cell: () => 5, edit: { editor: 'number', value: () => 5, save: () => undefined } },
    ]

    it('is named by the grid in place of the row, each time that it moves', async () => {
        const at = await mount(table({ columns: editable, editing: tableEditing }))
        const grid = await focusGrid(at)
        expect(named(at)?.getAttribute('role')).toBe('gridcell')
        expect(named(at)?.dataset.column).toBe('retries')
        expect(named(at)?.closest<HTMLElement>('[data-row]')?.dataset.row).toBe('nightly-export')
        expect(at.querySelectorAll('[role="gridcell"][id]')).toHaveLength(1)
        await key(grid, 'ArrowRight')
        expect(named(at)?.dataset.column).toBe('limit')
        await key(grid, 'ArrowDown')
        expect(named(at)?.dataset.column).toBe('limit')
        expect(named(at)?.closest<HTMLElement>('[data-row]')?.dataset.row).toBe('sync-inventory')
        expect(named(at)?.hasAttribute('data-cell-active')).toBe(true)
        expect(at.querySelectorAll('[role="gridcell"][id]')).toHaveLength(1)
    })

    it('is not named while its row is not drawn', async () => {
        const at = await mount(table({ columns: editable, editing: tableEditing, rows: many }))
        await focusGrid(at)
        expect(named(at)?.dataset.column).toBe('retries')
        await scrollTo(at, 6000)
        expect(gridOf(at).hasAttribute('aria-activedescendant')).toBe(false)
    })
})
