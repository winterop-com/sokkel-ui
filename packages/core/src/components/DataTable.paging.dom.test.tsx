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

async function rerender(element: ReactElement) {
    await act(async () => root?.render(element))
    await settle()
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
const press = async (target: Element) => act(async () => (target as HTMLElement).click())
const sizeSelect = (at: HTMLElement) => {
    const select = at.querySelector('select')
    if (select === null) throw new Error('no page size select')
    return select
}
async function chooseSize(at: HTMLElement, size: number) {
    const select = sizeSelect(at)
    await act(async () => {
        select.value = String(size)
        select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()
}

const frame = (table: ReactElement) => <div style={{ height: 400, overflow: 'auto' }}>{table}</div>

describe('client pages', () => {
    it('shows one page of the rows, and the pager moves through them, stopping at either end', async () => {
        const at = await mount(frame(<DataTable columns={columns} rows={runs(12)} rowKey={(run) => run.id} paging="client" pageSize={5} />))
        expect(shown(at)).toEqual(['run-0', 'run-1', 'run-2', 'run-3', 'run-4'])
        expect(at.textContent).toContain('1–5 of 12')
        expect(at.textContent).toContain('Page 1 of 3')
        expect(button(at, 'First page').disabled).toBe(true)
        expect(button(at, 'Previous page').disabled).toBe(true)

        await press(button(at, 'Next page'))
        expect(shown(at)).toEqual(['run-5', 'run-6', 'run-7', 'run-8', 'run-9'])
        expect(at.textContent).toContain('6–10 of 12')

        await press(button(at, 'Last page'))
        expect(shown(at)).toEqual(['run-10', 'run-11'])
        expect(at.textContent).toContain('11–12 of 12')
        expect(at.textContent).toContain('Page 3 of 3')
        expect(button(at, 'Next page').disabled).toBe(true)
        expect(button(at, 'Last page').disabled).toBe(true)

        await press(button(at, 'Previous page'))
        expect(shown(at)[0]).toBe('run-5')
        await press(button(at, 'First page'))
        expect(shown(at)[0]).toBe('run-0')
    })

    it('sorts every row before it pages them, and goes back to the first page on a new sort', async () => {
        const onPageChange = vi.fn()
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(12)}
                    rowKey={(run) => run.id}
                    paging="client"
                    pageSize={5}
                    defaultPage={1}
                    onPageChange={onPageChange}
                />,
            ),
        )
        expect(shown(at)[0]).toBe('run-5')
        const sort = [...at.querySelectorAll('[role="columnheader"] button')][0]
        if (sort === undefined) throw new Error('no sortable head')
        await press(sort)
        await press(sort)
        // Descending over all twelve, from the first page.
        expect(onPageChange).toHaveBeenLastCalledWith(0)
        expect(shown(at)).toEqual(['run-11', 'run-10', 'run-9', 'run-8', 'run-7'])
    })

    it('takes another page size from the pager, says it, and starts again from the first page', async () => {
        const onPageSizeChange = vi.fn()
        const onPageChange = vi.fn()
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(60)}
                    rowKey={(run) => run.id}
                    paging="client"
                    defaultPageSize={25}
                    pageSizes={[25, 50]}
                    defaultPage={1}
                    onPageChange={onPageChange}
                    onPageSizeChange={onPageSizeChange}
                />,
            ),
        )
        expect(at.textContent).toContain('26–50 of 60')
        expect([...sizeSelect(at).options].map((option) => option.value)).toEqual(['25', '50'])
        await chooseSize(at, 50)
        expect(onPageSizeChange).toHaveBeenCalledWith(50)
        expect(onPageChange).toHaveBeenLastCalledWith(0)
        // Only the rows in view are drawn; the first page now starts at the first row.
        expect(shown(at)[0]).toBe('run-0')
        expect(at.textContent).toContain('1–50 of 60')
        expect(at.textContent).toContain('Page 1 of 2')
    })

    it('moves to the last page, and says so, once the rows shrink under the page held', async () => {
        const onPageChange = vi.fn()
        const table = (count: number) =>
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(count)}
                    rowKey={(run) => run.id}
                    paging="client"
                    pageSize={5}
                    defaultPage={2}
                    onPageChange={onPageChange}
                />,
            )
        const at = await mount(table(12))
        expect(shown(at)).toEqual(['run-10', 'run-11'])
        await rerender(table(7))
        expect(onPageChange).toHaveBeenLastCalledWith(1)
        expect(shown(at)).toEqual(['run-5', 'run-6'])
    })

    it('counts no rows as 0–0 of 0 on one page', async () => {
        const at = await mount(frame(<DataTable columns={columns} rows={[]} rowKey={(run) => run.id} paging="client" pageSize={5} />))
        expect(at.textContent).toContain('0–0 of 0')
        expect(at.textContent).toContain('Page 1 of 1')
        expect(button(at, 'Next page').disabled).toBe(true)
    })
})

describe('server pages', () => {
    it('draws the rows it is given as the page, counts by the total, and asks the app for the page it moves to', async () => {
        const onPageChange = vi.fn()
        const table = (page: number) =>
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(10, page * 10)}
                    rowKey={(run) => run.id}
                    paging="server"
                    total={95}
                    pageSize={10}
                    page={page}
                    onPageChange={onPageChange}
                />,
            )
        const at = await mount(table(0))
        expect(shown(at)).toHaveLength(10)
        expect(at.textContent).toContain('1–10 of 95')
        expect(at.textContent).toContain('Page 1 of 10')

        await press(button(at, 'Next page'))
        expect(onPageChange).toHaveBeenLastCalledWith(1)
        // Held from outside: nothing moves until the app gives the page.
        expect(shown(at)[0]).toBe('run-0')
        await rerender(table(1))
        expect(shown(at)[0]).toBe('run-10')
        expect(at.textContent).toContain('11–20 of 95')

        await press(button(at, 'Last page'))
        expect(onPageChange).toHaveBeenLastCalledWith(9)
        await rerender(table(9))
        expect(at.textContent).toContain('91–95 of 95')
        expect(button(at, 'Next page').disabled).toBe(true)
    })

    it('never slices the page it is given, however many rows it holds', async () => {
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(8, 40)}
                    rowKey={(run) => run.id}
                    paging="server"
                    total={200}
                    pageSize={5}
                    defaultPage={8}
                />,
            ),
        )
        expect(shown(at)).toEqual(runs(8, 40).map((run) => run.id))
        expect(at.textContent).toContain('41–45 of 200')
    })

    it('stays on the page held while a server gives no total, counting the rows before it, and can go back', async () => {
        const onPageChange = vi.fn()
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(5, 10)}
                    rowKey={(run) => run.id}
                    paging="server"
                    pageSize={5}
                    page={2}
                    onPageChange={onPageChange}
                />,
            ),
        )
        expect(onPageChange).not.toHaveBeenCalled()
        expect(at.textContent).toContain('11–15 of 15')
        expect(at.textContent).toContain('Page 3 of 3')
        await press(button(at, 'Previous page'))
        expect(onPageChange).toHaveBeenLastCalledWith(1)
    })

    it('asks for the first page with a new page size', async () => {
        const onPageChange = vi.fn()
        const onPageSizeChange = vi.fn()
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(25, 25)}
                    rowKey={(run) => run.id}
                    paging="server"
                    total={300}
                    page={1}
                    onPageChange={onPageChange}
                    pageSize={25}
                    onPageSizeChange={onPageSizeChange}
                />,
            ),
        )
        await chooseSize(at, 100)
        expect(onPageSizeChange).toHaveBeenCalledWith(100)
        expect(onPageChange).toHaveBeenLastCalledWith(0)
    })

    it('asks for the first page when a head sorts, and leaves the sorting to the app with manualSort', async () => {
        const onPageChange = vi.fn()
        const onSortChange = vi.fn()
        const at = await mount(
            frame(
                <DataTable
                    columns={columns}
                    rows={runs(10, 30)}
                    rowKey={(run) => run.id}
                    paging="server"
                    total={100}
                    pageSize={10}
                    page={3}
                    onPageChange={onPageChange}
                    manualSort
                    onSortChange={onSortChange}
                />,
            ),
        )
        const sort = at.querySelector('[role="columnheader"] button')
        if (sort === null) throw new Error('no sortable head')
        await press(sort)
        expect(onPageChange).toHaveBeenLastCalledWith(0)
        expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'asc' })
        expect(shown(at)[0]).toBe('run-30')
    })
})
