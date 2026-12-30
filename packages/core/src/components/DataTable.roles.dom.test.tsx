// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { DataTable, type DataColumn, type DataTableProps } from './DataTable'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

interface Job {
    id: string
    team: string
}

// A box 400 tall, as wide as a test says, and columns that need 1000: happy-dom lays nothing out.
let width = 1000
const LAYOUT = { clientHeight: () => 400, clientWidth: () => width, offsetHeight: () => 40, offsetWidth: () => 1000 }
const before = new Map<string, PropertyDescriptor | undefined>()

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    for (const [name, get] of Object.entries(LAYOUT)) {
        before.set(name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name))
        Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get })
    }
})

afterAll(() => {
    for (const [name, descriptor] of before) {
        if (descriptor === undefined) Reflect.deleteProperty(HTMLElement.prototype, name)
        else Object.defineProperty(HTMLElement.prototype, name, descriptor)
    }
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    width = 1000
})

const columns: DataColumn<Job>[] = [
    { id: 'name', header: 'Name', width: '1fr', cell: (job) => job.id },
    { id: 'team', header: 'Team', width: '8rem', cell: (job) => job.team },
]
const jobs: Job[] = [
    { id: 'nightly-export', team: 'harbor' },
    { id: 'sync-inventory', team: 'depot' },
]

async function mount(more: Partial<DataTableProps<Job>> = {}) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    await act(async () => made.render(<DataTable columns={columns} rows={jobs} rowKey={(job) => job.id} {...more} />))
    for (let round = 0; round < 4; round++) await act(async () => new Promise((done) => setTimeout(done, 10)))
    return host
}

const grid = (at: HTMLElement) => at.querySelector<HTMLElement>('[role="grid"], [role="treegrid"]') as HTMLElement
const parentWithRole = (element: Element) => element.parentElement?.closest('[role]') ?? null

/** What a screen reader cannot reach in a grid: a control or a cell that is in no row, or a row in no grid. */
function strays(at: HTMLElement): string[] {
    const table = grid(at)
    const said: string[] = []
    for (const row of table.querySelectorAll('[role="row"]')) {
        const holder = parentWithRole(row)?.getAttribute('role') ?? ''
        if (!['grid', 'treegrid', 'rowgroup'].includes(holder)) said.push(`row in ${holder}`)
    }
    for (const cell of table.querySelectorAll('[role="gridcell"], [role="columnheader"]')) {
        if (parentWithRole(cell)?.getAttribute('role') !== 'row') said.push(`cell in ${parentWithRole(cell)?.getAttribute('role') ?? ''}`)
    }
    for (const control of table.querySelectorAll('button, [role="checkbox"], [role="alert"], [role="status"]')) {
        if (control.closest('[role="gridcell"], [role="columnheader"]') === null) said.push(`${control.tagName} in no cell`)
    }
    return said
}

const CHOSEN = { selected: new Set<string>(), onSelectedChange: () => undefined }
const MENU = { rowActions: () => [{ id: 'run', label: 'Run', onSelect: () => undefined }] }
const card = (job: Job): ReactElement => <b>{job.id}</b>

describe('the role of a table', () => {
    it('is a grid while its rows are flat', async () => {
        expect(grid(await mount()).getAttribute('role')).toBe('grid')
    })

    it.each([
        ['a tree', { childRows: () => [] }],
        ['groups', { groupBy: 'team' }],
        ['details', { detail: () => 'log' }],
    ] as [string, Partial<DataTableProps<Job>>][])('is a treegrid with %s, whose rows open', async (_, props) => {
        expect(grid(await mount(props)).getAttribute('role')).toBe('treegrid')
    })
})

describe('the rows and the cells of a table', () => {
    const FACES: [string, Partial<DataTableProps<Job>>][] = [
        ['a table', {}],
        ['a list', { variant: 'list' }],
        ['a list in groups', { variant: 'list', groupBy: 'team' }],
        ['cards', { card, defaultView: 'grid' }],
        ['cards in groups', { card, defaultView: 'grid', groupBy: 'team' }],
        ['a list to put in order', { variant: 'list', onReorder: () => undefined }],
        ['a table to put in order', { onReorder: () => undefined }],
        ['a table with more to load', { hasMore: true, onLoadMore: () => undefined, loadMore: 'button' }],
        ['an empty table', { rows: [], empty: <button type="button">Add a job</button> }],
        ['a failed read', { rows: [], error: 'The jobs did not load', onRetry: () => undefined }],
    ]

    it.each(FACES)('hold all the controls of %s', async (_, props) => {
        const at = await mount({ ...CHOSEN, ...MENU, ...props })
        expect(grid(at).querySelector('[role="gridcell"]')).not.toBeNull()
        expect(strays(at)).toEqual([])
    })

    it.each([
        ['cards', {}],
        ['cards in groups', { groupBy: 'team' }],
        ['compact cards', { stackLayout: 'compact' }],
        ['a list', { variant: 'list' }],
        ['a compact list', { variant: 'list', stackLayout: 'compact' }],
        ['a list in groups', { variant: 'list', groupBy: 'team' }],
        ['a list to put in order', { variant: 'list', onReorder: () => undefined }],
        ['a tree', { variant: 'list', childRows: (job) => (job.id === 'nightly-export' ? [{ id: 'fetch', team: 'harbor' }] : undefined) }],
    ] as [string, Partial<DataTableProps<Job>>][])('hold all the controls of %s on a phone', async (_, props) => {
        width = 390
        const at = await mount({ ...CHOSEN, ...MENU, ...props })
        expect(at.querySelector('[data-row]')?.matches('li, .group\\/card')).toBe(true)
        expect(strays(at)).toEqual([])
    })
})
