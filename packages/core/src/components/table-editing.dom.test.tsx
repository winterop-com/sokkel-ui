// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { DataTable, type DataColumn } from './DataTable'
import { LocaleProvider } from './LocaleProvider'
import { tableEditing } from './table-editing'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

interface Job {
    id: string
    amount: number | null
    due: string | null
    at: string | null
}

type Saved = [job: string, column: string, value: unknown]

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

const job = (id: string, amount: number | null = 12): Job => ({ id, amount, due: '2026-11-08', at: '02:30' })

/** A table of jobs with one editable column, which keeps what its cells save. */
function table(saved: Saved[], column: 'amount' | 'due' | 'at', rows: Job[], locale = 'en-US') {
    const columns: DataColumn<Job>[] = [
        { id: 'job', header: 'Job', width: '10rem', cell: (row) => row.id },
        column === 'amount'
            ? {
                  id: 'amount',
                  header: 'Amount',
                  width: '8rem',
                  cell: (row) => row.amount,
                  edit: { editor: 'number', value: (row) => row.amount, save: (row, value) => void saved.push([row.id, 'amount', value]) },
              }
            : column === 'due'
              ? {
                    id: 'due',
                    header: 'Due',
                    width: '10rem',
                    cell: (row) => row.due,
                    edit: { editor: 'date', value: (row) => row.due, save: (row, value) => void saved.push([row.id, 'due', value]) },
                }
              : {
                    id: 'at',
                    header: 'At',
                    width: '8rem',
                    cell: (row) => row.at,
                    edit: { editor: 'time', value: (row) => row.at, save: (row, value) => void saved.push([row.id, 'at', value]) },
                },
    ]
    return (
        <LocaleProvider locale={locale}>
            <div style={{ height: 400, overflow: 'auto' }}>
                <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} editing={tableEditing} />
            </div>
        </LocaleProvider>
    )
}

const gridOf = (at: HTMLElement) => at.querySelector<HTMLElement>('[role="grid"]') as HTMLElement
const cellOf = (at: HTMLElement, row: string, column = 'amount') =>
    at.querySelector<HTMLElement>(`[data-row="${row}"] [data-column="${column}"]`) as HTMLElement
const editorOf = (at: HTMLElement) => at.querySelector<HTMLInputElement>('[data-slot="inline-editor"] input')

async function key(target: HTMLElement, name: string) {
    await act(async () => void target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })))
    await settle()
}

/** Types text into an input as a browser does: the value set natively, then an input event. */
async function type(input: HTMLInputElement, text: string) {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    await act(async () => {
        set?.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await settle()
}

/** Presses a key on the table at rest, with the first editable cell the active one. */
async function pressAtRest(at: HTMLElement, name: string) {
    await act(async () => gridOf(at).focus())
    await settle()
    await key(gridOf(at), name)
    return editorOf(at) as HTMLInputElement
}

/** Moves the focus out of the table, as a press outside does. */
async function pressOutside() {
    const other = document.createElement('button')
    document.body.append(other)
    await act(async () => other.focus())
    await settle()
    other.remove()
}

/** Scrolls the rows far down, so the first rows leave the rows drawn. */
async function scrollAway(at: HTMLElement) {
    const scroller = (at.querySelector('[data-row]') as HTMLElement).closest('.overflow-auto') as HTMLElement
    await act(async () => {
        scroller.scrollTop = 6000
        scroller.dispatchEvent(new Event('scroll'))
    })
    await settle()
    return scroller
}

const many = () => Array.from({ length: 300 }, (_, index) => job(`job-${String(index)}`))

describe('a character typed on a number cell at rest', () => {
    for (const [first, rest, value] of [
        ['-', '5', -5],
        ['.', '5', 0.5],
        ['+', '5', 5],
        ['7', '5', 75],
    ] as const) {
        it(`opens the editor on "${first}", and "${rest}" after it saves ${String(value)}`, async () => {
            const saved: Saved[] = []
            const at = await mount(table(saved, 'amount', [job('nightly-export'), job('sync-inventory')]))
            const input = await pressAtRest(at, first)
            expect(input.value).toBe(first)
            await type(input, `${first}${rest}`)
            await key(input, 'Enter')
            expect(saved).toEqual([['nightly-export', 'amount', value]])
        })
    }

    it('reads a comma as the decimal mark only where the locale writes one', async () => {
        const saved: Saved[] = []
        const norwegian = await mount(table(saved, 'amount', [job('nightly-export')], 'nb-NO'))
        const input = await pressAtRest(norwegian, ',')
        expect(input.value).toBe(',')
        await type(input, ',5')
        await key(input, 'Enter')
        expect(saved).toEqual([['nightly-export', 'amount', 0.5]])
    })

    for (const sign of [',', '-']) {
        it(`refuses a lone "${sign}" in place, and saves nothing`, async () => {
            const saved: Saved[] = []
            const at = await mount(table(saved, 'amount', [job('nightly-export')], 'nb-NO'))
            const input = await pressAtRest(at, sign)
            await key(input, 'Enter')
            expect(saved).toEqual([])
            expect(editorOf(at)?.value).toBe(sign)
            expect(at.querySelector('[data-slot="inline-editor"] [aria-invalid="true"]')).not.toBeNull()
        })
    }
})

describe('a number cell in a locale with a decimal comma', () => {
    it('opens on the number as the cell writes it, and saves a number typed with a comma', async () => {
        const saved: Saved[] = []
        const at = await mount(table(saved, 'amount', [job('nightly-export', 1.5)], 'nb-NO'))
        const input = await pressAtRest(at, 'F2')
        expect(input.value).toBe('1,5')
        await type(input, '2,5')
        await key(input, 'Enter')
        expect(saved).toEqual([['nightly-export', 'amount', 2.5]])
    })

    it('saves nothing when the editor is left as it opened, or holds the same number written another way', async () => {
        const saved: Saved[] = []
        const at = await mount(table(saved, 'amount', [job('nightly-export', 1.5)], 'nb-NO'))
        await key(await pressAtRest(at, 'F2'), 'Enter')
        const input = await pressAtRest(at, 'F2')
        await type(input, '1,50')
        await pressOutside()
        expect(editorOf(at)).toBeNull()
        expect(saved).toEqual([])
        expect(cellOf(at, 'nightly-export').getAttribute('aria-invalid')).toBeNull()
    })

    it('reads digit groups as the save does, so 1,250 is a number where the group mark is a comma', async () => {
        const saved: Saved[] = []
        const at = await mount(table(saved, 'amount', [job('nightly-export')]))
        const input = await pressAtRest(at, 'F2')
        await type(input, '1,250')
        await key(input, 'Enter')
        expect(saved).toEqual([['nightly-export', 'amount', 1250]])
    })
})

describe('text that a number cell cannot read', () => {
    it('stays in the cell with its mark after a press outside, and the editor opens on it again', async () => {
        const saved: Saved[] = []
        const at = await mount(table(saved, 'amount', [job('nightly-export'), job('sync-inventory')]))
        await type(await pressAtRest(at, 'F2'), '12 kg')
        await pressOutside()
        const cell = cellOf(at, 'nightly-export')
        expect(editorOf(at)).toBeNull()
        expect(cell.textContent).toBe('12 kg')
        expect(cell.getAttribute('aria-invalid')).toBe('true')
        expect(cell.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Enter a number')
        expect(saved).toEqual([])
        expect((await pressAtRest(at, 'F2')).value).toBe('12 kg')
    })
})

describe('a number that the app refused', () => {
    it('is not saved again when its editor is left with the same number written another way', async () => {
        const asked: unknown[] = []
        const columns: DataColumn<Job>[] = [
            {
                id: 'amount',
                header: 'Amount',
                width: '8rem',
                cell: (row) => row.amount,
                edit: {
                    editor: 'number',
                    value: (row) => row.amount,
                    save: (_, value) => {
                        asked.push(value)
                        throw new Error('Too high')
                    },
                },
            },
        ]
        const at = await mount(
            <div style={{ height: 400, overflow: 'auto' }}>
                <DataTable columns={columns} rows={[job('nightly-export')]} rowKey={(row) => row.id} editing={tableEditing} />
            </div>,
        )
        const input = await pressAtRest(at, 'F2')
        await type(input, '2.5')
        await key(input, 'Enter')
        expect(asked).toEqual([2.5])
        // The editor opens again on the refused number. The same number written another way is the same draft.
        const again = await pressAtRest(at, 'F2')
        expect(again.value).toBe('2.5')
        await type(again, '2.50')
        await pressOutside()
        expect(editorOf(at)).toBeNull()
        expect(asked).toEqual([2.5])
        expect(cellOf(at, 'nightly-export').querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Too high')
    })
})

describe('an open editor whose row scrolls out of the rows drawn', () => {
    for (const [column, typed, message] of [
        ['amount', '12 kg', 'Enter a number'],
        ['amount', ',', 'Enter a number'],
        ['due', 'tomorrow', 'Could not save'],
        ['at', 'noon', 'Could not save'],
    ] as const) {
        it(`saves nothing for "${typed}" in the ${column} column, and keeps the text with a mark`, async () => {
            const saved: Saved[] = []
            const at = await mount(table(saved, column, many()))
            await type(await pressAtRest(at, 'F2'), typed)
            const scroller = await scrollAway(at)
            expect(at.querySelector('[data-row="job-0"]')).toBeNull()
            expect(saved).toEqual([])
            await act(async () => {
                scroller.scrollTop = 0
                scroller.dispatchEvent(new Event('scroll'))
            })
            await settle()
            const cell = cellOf(at, 'job-0', column)
            expect(cell.textContent).toBe(typed)
            expect(cell.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(message)
            expect(saved).toEqual([])
        })
    }

    it('saves what its field read', async () => {
        const saved: Saved[] = []
        const at = await mount(table(saved, 'amount', many(), 'nb-NO'))
        await type(await pressAtRest(at, 'F2'), '2,5')
        await scrollAway(at)
        expect(saved).toEqual([['job-0', 'amount', 2.5]])
    })
})

describe('a date or a time cell', () => {
    it('saves the day and the time that its field read, and nothing for an emptied field', async () => {
        const saved: Saved[] = []
        const dates = await mount(table(saved, 'due', [job('nightly-export')]))
        const day = await pressAtRest(dates, 'F2')
        expect(day.value).toBe('2026-11-08')
        await type(day, '2026.11.9')
        await key(day, 'Enter')
        expect(saved).toEqual([['nightly-export', 'due', '2026-11-09']])
        act(() => root?.unmount())
        host?.remove()
        saved.length = 0
        const times = await mount(table(saved, 'at', [job('nightly-export')]))
        const time = await pressAtRest(times, 'F2')
        expect(time.value).toBe('02:30')
        await type(time, '930')
        await key(time, 'Enter')
        await type(await pressAtRest(times, 'Backspace'), '')
        await key(editorOf(times) as HTMLInputElement, 'Enter')
        expect(saved).toEqual([
            ['nightly-export', 'at', '09:30'],
            ['nightly-export', 'at', null],
        ])
    })
})
