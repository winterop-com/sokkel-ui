// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { DataTable, type DataColumn } from './DataTable'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

interface Run {
    id: string
    name: string
    order: number
}

const columns: DataColumn<Run>[] = [{ id: 'name', header: 'Name', width: '1fr', cell: (run) => run.name, sortValue: (run) => run.order }]
const runs = (count: number, from = 0): Run[] =>
    Array.from({ length: count }, (_, index) => ({
        id: `run-${String(from + index)}`,
        name: `run ${String(from + index)}`,
        order: from + index,
    }))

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

async function mount(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    await act(async () => made.render(element))
    await settle()
    return host
}

/** Lets promises answer and the effects they set off run. */
async function settle() {
    for (let round = 0; round < 4; round++) await act(async () => new Promise((done) => setTimeout(done, 10)))
}

const button = (at: HTMLElement, name: string) => {
    const found = [...at.querySelectorAll('button')].find(
        (one) => one.textContent?.trim() === name || one.getAttribute('aria-label') === name,
    )
    if (found === undefined) throw new Error(`no button ${name}`)
    return found
}
const shown = (at: HTMLElement) => [...at.querySelectorAll('[data-row]')].map((row) => row.getAttribute('data-row'))
const frame = (table: ReactElement) => <div style={{ height: 400, overflow: 'auto' }}>{table}</div>

const grid = (at: HTMLElement) => {
    const found = at.querySelector<HTMLElement>('[role="grid"], [role="treegrid"]')
    if (found === null) throw new Error('no grid')
    return found
}
const rowOf = (at: HTMLElement, key: string) => {
    const found = at.querySelector<HTMLElement>(`[data-row="${key}"]`)
    if (found === null) throw new Error(`no row ${key}`)
    return found
}
const chosen = (at: HTMLElement) => [...at.querySelectorAll('[data-row][aria-selected="true"]')].map((row) => row.getAttribute('data-row'))
const activeRow = (at: HTMLElement) => at.querySelector('[data-row][data-active]')?.getAttribute('data-row')
const pressRow = async (at: HTMLElement, key: string, keys: MouseEventInit = {}) =>
    act(async () => {
        rowOf(at, key).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...keys }))
    })
async function focusGrid(at: HTMLElement) {
    await act(async () => grid(at).focus())
}
async function key(at: HTMLElement, name: string, init: KeyboardEventInit = {}) {
    const target = (document.activeElement as HTMLElement | null) ?? grid(at)
    await act(async () => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }))
    })
}
/** Tells the rows' scroller it moved, as a browser does once a key scrolls it: happy-dom sends no scroll of its own. */
async function scrolled(at: HTMLElement) {
    await act(async () => {
        for (const box of at.querySelectorAll('*')) box.dispatchEvent(new Event('scroll'))
    })
    await settle()
}
const selectedOf = (spy: ReturnType<typeof vi.fn>) => [...((spy.mock.lastCall?.[0] as ReadonlySet<string> | undefined) ?? [])].sort()

describe('selection by press', () => {
    it('picks a range with Shift from the row last picked, and adds or drops one row with Ctrl or Cmd', async () => {
        const onSelectionChange = vi.fn()
        const onOpen = vi.fn()
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(6)}
                    rowKey={(run) => run.id}
                    selectable
                    onSelectedChange={onSelectionChange}
                    onOpen={onOpen}
                />,
            ),
        )
        await pressRow(at, 'run-1', { ctrlKey: true })
        expect(chosen(at)).toEqual(['run-1'])
        await pressRow(at, 'run-4', { shiftKey: true })
        expect(chosen(at)).toEqual(['run-1', 'run-2', 'run-3', 'run-4'])
        expect(selectedOf(onSelectionChange)).toEqual(['run-1', 'run-2', 'run-3', 'run-4'])
        await pressRow(at, 'run-2', { metaKey: true })
        expect(chosen(at)).toEqual(['run-1', 'run-3', 'run-4'])
        // A plain press opens the row and leaves the selection.
        await pressRow(at, 'run-5')
        expect(onOpen).toHaveBeenCalledWith(runs(6)[5])
        expect(chosen(at)).toEqual(['run-1', 'run-3', 'run-4'])
        expect(at.textContent).toContain('3 selected')
    })

    it('drops a range with Shift when its start was dropped, and Clear empties the selection', async () => {
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(6)}
                    rowKey={(run) => run.id}
                    selectable
                    defaultSelected={new Set(['run-0', 'run-1', 'run-2', 'run-3'])}
                />,
            ),
        )
        await pressRow(at, 'run-0', { ctrlKey: true })
        await pressRow(at, 'run-2', { shiftKey: true })
        expect(chosen(at)).toEqual(['run-3'])
        await act(async () => button(at, 'Clear').click())
        expect(chosen(at)).toEqual([])
        expect(at.textContent).not.toContain('selected')
    })
})

describe('the head box', () => {
    it('selects every row, and none once all are', async () => {
        const at = await mount(frame(<DataTable columns={columns} rows={runs(4)} rowKey={(run) => run.id} selectable />))
        const box = () => {
            const found = at.querySelector<HTMLElement>('[aria-label="Select all rows"]')
            if (found === null) throw new Error('no head box')
            return found
        }
        await act(async () => box().click())
        expect(chosen(at)).toEqual(['run-0', 'run-1', 'run-2', 'run-3'])
        await act(async () => box().click())
        expect(chosen(at)).toEqual([])
    })

    it('selects the client page shown, then offers every row on every page', async () => {
        const onSelectionChange = vi.fn()
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(12)}
                    rowKey={(run) => run.id}
                    selectable
                    onSelectedChange={onSelectionChange}
                    paging="client"
                    pageSize={5}
                />,
            ),
        )
        await act(async () => at.querySelector<HTMLElement>('[aria-label="Select all rows"]')?.click())
        expect(selectedOf(onSelectionChange)).toEqual(['run-0', 'run-1', 'run-2', 'run-3', 'run-4'])
        await act(async () => button(at, 'Select all 12').click())
        expect(onSelectionChange.mock.lastCall?.[0].size).toBe(12)
        expect(at.textContent).toContain('All 12 selected')
        expect([...at.querySelectorAll('button')].some((one) => one.textContent === 'Select all 12')).toBe(false)
    })

    it('with server pages asks the app to select every page, and offers nothing without onSelectAllPages', async () => {
        const onSelectAllPages = vi.fn()
        const table = (every?: () => void) =>
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(5)}
                    rowKey={(run) => run.id}
                    selectable
                    defaultSelected={new Set(runs(5).map((run) => run.id))}
                    paging="server"
                    total={40}
                    pageSize={5}
                    onSelectAllPages={every}
                />,
            )
        const at = await mount(table(onSelectAllPages))
        await act(async () => button(at, 'Select all 40').click())
        expect(onSelectAllPages).toHaveBeenCalledTimes(1)
        act(() => root?.unmount())
        const bare = await mount(table())
        expect(bare.textContent).toContain('5 selected')
        expect(bare.textContent).not.toContain('Select all 40')
    })
})

describe('keys on the rows', () => {
    it('moves the active row with the arrows, Home, End and the page keys, stopping at the ends', async () => {
        const at = await mount(frame(<DataTable columns={columns} rows={runs(30)} rowKey={(run) => run.id} />))
        await focusGrid(at)
        expect(activeRow(at)).toBe('run-0')
        await key(at, 'ArrowDown')
        await key(at, 'ArrowDown')
        expect(activeRow(at)).toBe('run-2')
        await key(at, 'ArrowUp')
        expect(activeRow(at)).toBe('run-1')
        // A view 400 tall of rows 40 tall: a page key moves nine rows, one kept in view.
        await key(at, 'PageDown')
        expect(activeRow(at)).toBe('run-10')
        await key(at, 'PageUp')
        expect(activeRow(at)).toBe('run-1')
        await key(at, 'End')
        await scrolled(at)
        expect(activeRow(at)).toBe('run-29')
        await key(at, 'ArrowDown')
        expect(activeRow(at)).toBe('run-29')
        await key(at, 'Home')
        await scrolled(at)
        expect(activeRow(at)).toBe('run-0')
    })

    it('opens the active row with Enter, and with Space when rows are not selected', async () => {
        const onOpen = vi.fn()
        const at = await mount(frame(<DataTable columns={columns} rows={runs(3)} rowKey={(run) => run.id} onOpen={onOpen} />))
        await focusGrid(at)
        await key(at, 'ArrowDown')
        await key(at, 'Enter')
        expect(onOpen).toHaveBeenLastCalledWith(runs(3)[1])
        await key(at, ' ')
        expect(onOpen).toHaveBeenCalledTimes(2)
    })

    it('selects with Space where rows are selected, a range with Shift and Space, and Enter still opens', async () => {
        const onOpen = vi.fn()
        const at = await mount(frame(<DataTable columns={columns} rows={runs(5)} rowKey={(run) => run.id} selectable onOpen={onOpen} />))
        await focusGrid(at)
        await key(at, ' ')
        expect(chosen(at)).toEqual(['run-0'])
        await key(at, 'ArrowDown')
        await key(at, 'ArrowDown')
        await key(at, ' ', { shiftKey: true })
        expect(chosen(at)).toEqual(['run-0', 'run-1', 'run-2'])
        await key(at, ' ')
        expect(chosen(at)).toEqual(['run-0', 'run-1'])
        expect(onOpen).not.toHaveBeenCalled()
        await key(at, 'Enter')
        expect(onOpen).toHaveBeenCalledWith(runs(5)[2])
    })

    it('moves only through the page shown', async () => {
        const at = await mount(
            frame(<DataTable columns={columns} rows={runs(12)} rowKey={(run) => run.id} paging="client" pageSize={5} defaultPage={1} />),
        )
        await focusGrid(at)
        expect(activeRow(at)).toBe('run-5')
        await key(at, 'End')
        expect(activeRow(at)).toBe('run-9')
    })

    it('enters the head row with Up from the first row, sorts there with Enter, and comes back with Down', async () => {
        const onSortChange = vi.fn()
        const at = await mount(frame(<DataTable columns={columns} rows={runs(3)} rowKey={(run) => run.id} onSortChange={onSortChange} />))
        await focusGrid(at)
        await key(at, 'ArrowUp')
        const head = at.querySelector('[role="columnheader"] button')
        expect(document.activeElement).toBe(head)
        expect(activeRow(at)).toBeUndefined()
        await key(at, 'Enter')
        expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'asc' })
        await key(at, 'ArrowDown')
        expect(document.activeElement).toBe(grid(at))
        expect(activeRow(at)).toBe('run-0')
    })

    it('opens and closes a branch with Right and Left, and Left on a child goes to its parent', async () => {
        interface Step {
            id: string
            name: string
            steps?: Step[]
        }
        const tree: Step[] = [
            { id: 'nightly-export', name: 'nightly-export', steps: [{ id: 'nightly-export/fetch', name: 'fetch' }] },
            { id: 'send-digest', name: 'send-digest' },
        ]
        const at = await mount(
            frame(
                <DataTable
                    columns={[{ id: 'name', header: 'Name', width: '1fr', cell: (row: Step) => row.name }]}
                    rows={tree}
                    rowKey={(row) => row.id}
                    childRows={(row) => row.steps}
                />,
            ),
        )
        await focusGrid(at)
        await key(at, 'ArrowRight')
        expect(shown(at)).toEqual(['nightly-export', 'nightly-export/fetch', 'send-digest'])
        await key(at, 'ArrowDown')
        expect(activeRow(at)).toBe('nightly-export/fetch')
        await key(at, 'ArrowLeft')
        expect(activeRow(at)).toBe('nightly-export')
        await key(at, 'ArrowLeft')
        expect(shown(at)).toEqual(['nightly-export', 'send-digest'])
    })
})
