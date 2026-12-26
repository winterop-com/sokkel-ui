// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { DataTable, type DataColumn, type DataTableProps } from './DataTable'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

interface Job {
    id: string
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
    for (let round = 0; round < 6; round++) await act(async () => new Promise((done) => setTimeout(done, 20)))
}

/** Draws the element and waits for the parts of the menu. */
async function mount(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    await act(async () => made.render(element))
    await settle()
    return host
}

/** Draws the element and returns in the same turn, so no part that loads can be here yet. */
function mountAtOnce(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
    return host
}

const columns: DataColumn<Job>[] = [{ id: 'name', header: 'Name', width: '1fr', sortValue: (job) => job.id, cell: (job) => job.id }]
const jobs: Job[] = [{ id: 'nightly-export' }, { id: 'sync-inventory' }, { id: 'rebuild-index' }]
const many = Array.from({ length: 300 }, (_, index) => ({ id: `job-${String(index)}` }))

/** A table of jobs whose rows have a menu, which keeps what its actions did. */
function table(done: string[], more: Partial<DataTableProps<Job>> = {}) {
    return (
        <div style={{ height: 400, overflow: 'auto' }}>
            <DataTable
                columns={columns}
                rows={jobs}
                rowKey={(job) => job.id}
                rowActions={(job) => [
                    { id: 'rerun', label: 'Run again', inline: true, icon: <i />, onSelect: () => void done.push(`rerun ${job.id}`) },
                    { id: 'delete', label: 'Delete', destructive: true, onSelect: () => void done.push(`delete ${job.id}`) },
                ]}
                {...more}
            />
        </div>
    )
}

const gridOf = (at: HTMLElement) => at.querySelector<HTMLElement>('[role="grid"]') as HTMLElement
const activeRow = (at: HTMLElement) => at.querySelector<HTMLElement>('[data-row][data-active]')?.dataset.row
const menuOf = () => document.querySelector<HTMLElement>('[role="menu"]')
const itemsOf = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].map((item) => item.textContent)

async function key(target: Element, name: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })
    await act(async () => void target.dispatchEvent(event))
    await settle()
    return event
}

/** Puts the focus on the table, which makes its first row the active one. */
async function focusGrid(at: HTMLElement) {
    await act(async () => gridOf(at).focus())
    await settle()
    return gridOf(at)
}

const MENU_KEYS: [name: string, key: string, init: KeyboardEventInit][] = [
    ['Shift+F10', 'F10', { shiftKey: true }],
    ['the menu key', 'ContextMenu', {}],
]

// This test must be the first: the parts of the menu load one time for all the tests of the file.
describe('a key pressed before the parts of the menu are here', () => {
    it('opens the menu of the active row when the parts come', async () => {
        // The draw, the focus and the key are in one turn. Thus the parts, which load after the draw, cannot be here.
        const at = mountAtOnce(table([]))
        expect(at.querySelector('[data-slot="context-menu-trigger"]')).toBeNull()
        act(() => gridOf(at).focus())
        const event = new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true })
        act(() => void gridOf(at).dispatchEvent(event))
        expect(event.defaultPrevented).toBe(true)
        expect(menuOf()).toBeNull()
        for (let round = 0; round < 20 && menuOf() === null; round++) await settle()
        expect(itemsOf()).toEqual(['Run again', 'Delete'])
        expect(activeRow(at)).toBe('nightly-export')
    })
})

describe('the active row’s menu by a key', () => {
    for (const [name, pressed, init] of MENU_KEYS) {
        it(`opens on ${name}, with every action, and stops the default of the key`, async () => {
            const done: string[] = []
            const at = await mount(table(done))
            const grid = await focusGrid(at)
            await key(grid, 'ArrowDown')
            const event = await key(grid, pressed, init)
            expect(event.defaultPrevented).toBe(true)
            expect(itemsOf()).toEqual(['Run again', 'Delete'])
            expect(activeRow(at)).toBe('sync-inventory')
            await act(async () => document.querySelectorAll<HTMLElement>('[role="menuitem"]')[1].click())
            await settle()
            expect(done).toEqual(['delete sync-inventory'])
        })

        it(`opens on ${name} when the rows have no menu button`, async () => {
            const at = await mount(table([], { actionButton: 'none' }))
            expect(at.querySelector('[data-row] [aria-haspopup="menu"]')).toBeNull()
            await key(await focusGrid(at), pressed, init)
            expect(itemsOf()).toEqual(['Run again', 'Delete'])
        })

        it(`opens on ${name} in the grid view`, async () => {
            const at = await mount(table([], { card: (job) => <span>{job.id}</span>, defaultView: 'grid' }))
            expect(at.querySelector('[data-row="nightly-export"]')?.className).toContain('group/card')
            await key(await focusGrid(at), pressed, init)
            expect(itemsOf()).toEqual(['Run again', 'Delete'])
        })
    }

    it('gives the focus back to the table on Escape', async () => {
        const at = await mount(table([]))
        const grid = await focusGrid(at)
        await key(grid, 'F10', { shiftKey: true })
        const menu = menuOf() as HTMLElement
        expect(menu.contains(document.activeElement)).toBe(true)
        await key(document.activeElement as Element, 'Escape')
        expect(menuOf()).toBeNull()
        expect(document.activeElement).toBe(grid)
        expect(activeRow(at)).toBe('nightly-export')
    })

    it('gives the focus back to the table after a choice', async () => {
        const done: string[] = []
        const at = await mount(table(done))
        const grid = await focusGrid(at)
        await key(grid, 'ContextMenu')
        await act(async () => document.querySelectorAll<HTMLElement>('[role="menuitem"]')[0].click())
        await settle()
        expect(done).toEqual(['rerun nightly-export'])
        expect(menuOf()).toBeNull()
        expect(document.activeElement).toBe(grid)
    })

    it('brings an active row that is not drawn into the page, then opens its menu', async () => {
        const at = await mount(table([], { rows: many }))
        const grid = await focusGrid(at)
        const scroller = (at.querySelector('[data-row]') as HTMLElement).closest('.overflow-auto') as HTMLElement
        await act(async () => {
            scroller.scrollTop = 6000
            scroller.dispatchEvent(new Event('scroll'))
        })
        await settle()
        expect(at.querySelector('[data-row="job-0"]')).toBeNull()
        await key(grid, 'F10', { shiftKey: true })
        expect(scroller.scrollTop).toBe(0)
        expect(menuOf()).toBeNull()
        // A browser sends the scroll event itself.
        await act(async () => void scroller.dispatchEvent(new Event('scroll')))
        await settle()
        expect(at.querySelector('[data-row="job-0"]')).not.toBeNull()
        expect(itemsOf()).toEqual(['Run again', 'Delete'])
    })

    it('opens on the event that a browser sends to the table for the menu key', async () => {
        const at = await mount(table([]))
        const grid = await focusGrid(at)
        const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 0 })
        await act(async () => void grid.dispatchEvent(event))
        await settle()
        expect(event.defaultPrevented).toBe(true)
        expect(itemsOf()).toEqual(['Run again', 'Delete'])
    })

    it('leaves a right click on the table itself to the browser', async () => {
        const at = await mount(table([]))
        const grid = await focusGrid(at)
        const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
        await act(async () => void grid.dispatchEvent(event))
        await settle()
        expect(event.defaultPrevented).toBe(false)
        expect(menuOf()).toBeNull()
    })
})

describe('the active row’s menu by a key, with the rows stacked', () => {
    // A box 300 wide, narrower than the columns, stacks the rows.
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    beforeEach(() => Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 300 }))
    afterEach(() => {
        if (width !== undefined) Object.defineProperty(HTMLElement.prototype, 'clientWidth', width)
    })

    for (const [name, pressed, init] of MENU_KEYS) {
        it(`opens on ${name}`, async () => {
            const done: string[] = []
            const wide: DataColumn<Job>[] = [...columns, { id: 'host', header: 'Host', width: '24rem', cell: () => 'example.org' }]
            const at = await mount(table(done, { columns: wide, actionButton: 'none' }))
            expect(at.querySelector('[data-row="nightly-export"]')?.className).toContain('group/card')
            const grid = await focusGrid(at)
            await key(grid, 'ArrowDown')
            await key(grid, pressed, init)
            expect(itemsOf()).toEqual(['Run again', 'Delete'])
            await act(async () => document.querySelectorAll<HTMLElement>('[role="menuitem"]')[0].click())
            await settle()
            expect(done).toEqual(['rerun sync-inventory'])
            expect(document.activeElement).toBe(grid)
        })
    }
})

describe('a key that has no menu to open', () => {
    it('leaves the key to the browser on a row without actions', async () => {
        const at = await mount(
            table([], {
                rowActions: (job) => (job.id === 'nightly-export' ? [] : [{ id: 'stop', label: 'Stop', onSelect: () => undefined }]),
            }),
        )
        const grid = await focusGrid(at)
        for (const [, pressed, init] of MENU_KEYS) {
            const event = await key(grid, pressed, init)
            expect(event.defaultPrevented).toBe(false)
            expect(menuOf()).toBeNull()
        }
        await key(grid, 'ArrowDown')
        await key(grid, 'F10', { shiftKey: true })
        expect(itemsOf()).toEqual(['Stop'])
    })

    it('opens nothing while the keys are in the head row', async () => {
        const at = await mount(table([]))
        const grid = await focusGrid(at)
        await key(grid, 'ArrowUp')
        const head = document.activeElement as HTMLElement
        expect(head.closest('[role="columnheader"]')).not.toBeNull()
        const event = await key(head, 'F10', { shiftKey: true })
        expect(event.defaultPrevented).toBe(false)
        expect(menuOf()).toBeNull()
    })

    it('opens nothing on F10 alone, or with Alt, Ctrl or Cmd', async () => {
        const at = await mount(table([]))
        const grid = await focusGrid(at)
        for (const init of [{}, { shiftKey: true, altKey: true }, { shiftKey: true, ctrlKey: true }, { shiftKey: true, metaKey: true }]) {
            const event = await key(grid, 'F10', init)
            expect(event.defaultPrevented).toBe(false)
        }
        expect(menuOf()).toBeNull()
    })
})
