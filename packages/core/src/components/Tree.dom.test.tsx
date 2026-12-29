// @vitest-environment happy-dom
import { EyeOff } from 'lucide-react'
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Tree, type TreeNode, type TreeProps } from './Tree'
import { TOOLTIP_DELAY } from './ui/tooltip'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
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

/** Lets promises answer, frames run and the effects they set off finish. */
async function settle() {
    for (let round = 0; round < 4; round++) await act(async () => new Promise((done) => setTimeout(done, 20)))
}

const rowOf = (at: HTMLElement, id: string) => at.querySelector<HTMLElement>(`[data-id="${id}"]`)

const sites: TreeNode[] = [
    {
        id: 'europe',
        label: 'Europe',
        children: [{ id: 'norway', label: 'Norway', children: [{ id: 'bergen', label: 'Bergen' }] }],
    },
    { id: 'asia', label: 'Asia', hasChildren: true },
]

describe('a long tree', () => {
    it('keeps the focus on its row once the row scrolls out of the rows drawn', async () => {
        const nodes = Array.from({ length: 300 }, (_, index) => ({ id: `site-${String(index)}`, label: `Site ${String(index)}` }))
        const at = await mount(
            <div style={{ height: '400px', overflowY: 'auto' }}>
                <Tree nodes={nodes} selectionMode="none" label="Sites" />
            </div>,
        )
        const box = at.firstElementChild as HTMLElement
        const list = at.querySelector<HTMLElement>('[role="tree"]')
        if (list === null) throw new Error('no tree')
        // happy-dom lays nothing out: the list stands as far above the box as the box is scrolled.
        let scrolled = 0
        list.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: -scrolled, width: 300, height: 9600 })

        const first = rowOf(at, 'site-0')
        await act(async () => first?.focus())
        expect(document.activeElement).toBe(first)

        scrolled = 4000
        await act(async () => box.dispatchEvent(new Event('scroll')))
        await settle()
        // The rows drawn are now far below the first, and the first is still drawn and focused.
        expect(rowOf(at, 'site-125')).not.toBeNull()
        expect(document.activeElement?.getAttribute('data-id')).toBe('site-0')
        expect(rowOf(at, 'site-0')?.style.position).toBe('absolute')

        // Once the focus leaves, the row is no longer kept.
        await act(async () => rowOf(at, 'site-0')?.blur())
        await settle()
        expect(rowOf(at, 'site-0')).toBeNull()
    })
})

describe('a choice', () => {
    it('is opened to when the tree is first drawn', async () => {
        const at = await mount(<Tree nodes={sites} selected={['bergen']} label="Sites" />)
        expect(rowOf(at, 'bergen')?.getAttribute('aria-selected')).toBe('true')
    })

    it('not in the tree yet is opened to once it arrives', async () => {
        const props: TreeProps = { nodes: sites, label: 'Sites' }
        const at = await mount(<Tree {...props} selected={[]} />)
        await rerender(<Tree {...props} selected={['osaka']} />)
        expect(rowOf(at, 'osaka')).toBeNull()
        const arrived: TreeNode[] = [
            sites[0],
            { id: 'asia', label: 'Asia', children: [{ id: 'japan', label: 'Japan', children: [{ id: 'osaka', label: 'Osaka' }] }] },
        ]
        await rerender(<Tree {...props} nodes={arrived} selected={['osaka']} />)
        expect(rowOf(at, 'osaka')?.getAttribute('aria-selected')).toBe('true')
    })
})

describe('a level that did not load', () => {
    it('asks again once closed and opened', async () => {
        const loadChildren = vi.fn(async (): Promise<TreeNode[]> => {
            throw new Error('refused')
        })
        const at = await mount(<Tree nodes={sites} defaultExpanded={['asia']} loadChildren={loadChildren} label="Sites" />)
        expect(loadChildren).toHaveBeenCalledTimes(1)
        expect(at.textContent).toContain('This level did not load.')
        const toggle = rowOf(at, 'asia')?.querySelector('button')
        await act(async () => toggle?.click())
        await settle()
        await act(async () => rowOf(at, 'asia')?.querySelector('button')?.click())
        await settle()
        expect(loadChildren).toHaveBeenCalledTimes(2)
    })
})

describe('a function of the app that throws at once', () => {
    // Not async functions: each throws in the call, before it gives a promise.
    it('leaves the tree drawn, with the line of a level that did not load', async () => {
        const loadChildren = vi.fn((): Promise<TreeNode[]> => {
            throw new Error('No token')
        })
        const at = await mount(<Tree nodes={sites} defaultExpanded={['asia']} loadChildren={loadChildren} label="Sites" />)
        expect(loadChildren).toHaveBeenCalledTimes(1)
        expect(rowOf(at, 'europe')).not.toBeNull()
        expect(at.textContent).toContain('This level did not load.')
    })

    it('leaves the tree drawn, with the line of a search that did not answer', async () => {
        const search = vi.fn((): Promise<never[]> => {
            throw new Error('No token')
        })
        const at = await mount(<Tree nodes={sites} search={search} query="ber" label="Sites" />)
        expect(search).toHaveBeenCalledTimes(1)
        expect(at.querySelector('[role="tree"]')).not.toBeNull()
        expect(at.textContent).toContain('The search did not answer.')
    })
})

describe('a branch with nothing in it', () => {
    it('opens by its arrow to a row that says it is empty, in the words given', async () => {
        const nodes: TreeNode[] = [{ id: 'juniper', label: 'Juniper', children: [] }]
        const at = await mount(<Tree nodes={nodes} label="Folders" words={{ emptyBranch: 'Nothing here' }} />)
        const row = rowOf(at, 'juniper')
        expect(row?.getAttribute('aria-expanded')).toBe('false')
        await act(async () => row?.querySelector('button')?.click())
        expect(rowOf(at, 'juniper')?.getAttribute('aria-expanded')).toBe('true')
        expect(at.textContent).toContain('Nothing here')
    })
})

describe('a row that moves', () => {
    it('keeps the press on its menu button, which the drag leaves alone', async () => {
        const at = await mount(
            <Tree
                nodes={sites}
                selectionMode="none"
                onMove={() => undefined}
                actions={() => [{ id: 'rename', label: 'Rename', onSelect: () => undefined }]}
                label="Sites"
            />,
        )
        const menu = rowOf(at, 'asia')?.querySelector('[aria-label="Actions"]')
        expect(menu).toBeDefined()
        // A press inside `data-no-drag` is the control's own, never the start of a drag.
        expect(menu?.closest('[data-no-drag]')).not.toBeNull()
    })
})

describe('the end of a row with a menu', () => {
    const actions = () => [{ id: 'rename', label: 'Rename', onSelect: () => undefined }]
    const nodes: TreeNode[] = [
        { id: 'plain', label: 'Plain' },
        { id: 'counted', label: 'Counted', meta: '12 %' },
    ]
    const metaOf = (at: HTMLElement) => [...(rowOf(at, 'counted')?.children ?? [])].find((part) => part.textContent === '12 %')

    it('fades only the label of a row that has nothing after it, and moves a meta beside the button', async () => {
        const at = await mount(<Tree label="Sites" nodes={nodes} actions={actions} />)
        expect(rowOf(at, 'plain')?.innerHTML).toContain('mask-image')
        expect(rowOf(at, 'counted')?.innerHTML).not.toContain('mask-image')
        expect(metaOf(at)?.className).toContain(':mr-6')
        await rerender(<Tree label="Sites" nodes={nodes} />)
        expect(rowOf(at, 'plain')?.innerHTML).not.toContain('mask-image')
        expect(metaOf(at)?.className).not.toContain(':mr-6')
    })

    it('moves the toggles once, with the meta before them', async () => {
        const toggle = { id: 'shown', label: 'Shown', icon: EyeOff, value: () => true, onValueChange: () => undefined }
        const at = await mount(<Tree label="Sites" nodes={nodes} actions={actions} rowToggles={[toggle]} />)
        const row = rowOf(at, 'counted')
        expect(row?.innerHTML).not.toContain('mask-image')
        expect(row?.innerHTML.split(':mr-6')).toHaveLength(2)
        expect(metaOf(at)?.className).not.toContain(':mr-6')
    })
})

describe('openOnChoose', () => {
    it('opens a closed branch as it is chosen, and leaves one closed without it', async () => {
        const onSelect = vi.fn()
        const at = await mount(<Tree label="Sites" nodes={sites} onSelectedChange={onSelect} openOnChoose />)
        expect(rowOf(at, 'norway')).toBeNull()
        await act(async () => rowOf(at, 'europe')?.click())
        expect(onSelect).toHaveBeenLastCalledWith(['europe'])
        expect(rowOf(at, 'europe')?.getAttribute('aria-expanded')).toBe('true')
        expect(rowOf(at, 'norway')).not.toBeNull()
        // Chosen again, an open branch stays open.
        await act(async () => rowOf(at, 'europe')?.click())
        expect(rowOf(at, 'norway')).not.toBeNull()

        await rerender(<Tree label="Sites" nodes={sites} onSelectedChange={onSelect} key="plain" />)
        await act(async () => rowOf(at, 'europe')?.click())
        expect(rowOf(at, 'europe')?.getAttribute('aria-expanded')).toBe('false')
    })
})

describe('a branch of many thousand rows', () => {
    const big = (count: number): TreeNode[] => [
        {
            id: 'films',
            label: 'films',
            children: Array.from({ length: count }, (_, index) => ({
                id: `film-${String(index)}`,
                label: `Film ${String(count - index)}`,
            })),
        },
    ]
    const order = { sorted: true, band: (node: TreeNode) => (node.children === undefined ? 'notes' : 'folders') }

    /** The time to open the branch by choosing it, then to go to its last row by key. */
    async function openAndEnd(count: number): Promise<number> {
        const at = await mount(
            <div style={{ height: '400px', overflowY: 'auto' }}>
                <Tree
                    nodes={big(count)}
                    label="Notes"
                    selectionMode="single"
                    selected={[]}
                    onSelectedChange={() => undefined}
                    openOnChoose
                    order={order}
                    onMove={() => undefined}
                />
            </div>,
        )
        const branch = rowOf(at, 'films')
        if (branch === null) throw new Error('no branch')
        const started = performance.now()
        await act(async () => branch.click())
        await act(async () => branch.focus())
        await act(async () => branch.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })))
        const took = performance.now() - started
        expect(at.querySelectorAll('[role="treeitem"]').length).toBeLessThan(200)
        act(() => root?.unmount())
        host?.remove()
        root = undefined
        host = undefined
        return took
    }

    it(
        'opens and walks a branch of 50,000 in time that grows with its rows, drawing only those in view',
        { retry: 3, timeout: 120_000 },
        async () => {
            await openAndEnd(500)
            const short = Math.min(await openAndEnd(5_000), await openAndEnd(5_000))
            const long = Math.min(await openAndEnd(50_000), await openAndEnd(50_000))
            if (long < 100) return
            expect(long / Math.max(short, 1)).toBeLessThan(30)
        },
    )
})

/** The tooltip a row shows once it has the focus, or undefined when none shows. */
async function tipOf(row: Element | null | undefined): Promise<string | undefined> {
    await act(async () => {
        ;(row as HTMLElement | null | undefined)?.focus()
        await Promise.resolve()
    })
    const tip = document.querySelector('[data-slot="tooltip-content"]')?.textContent ?? undefined
    await act(async () => {
        ;(row as HTMLElement | null | undefined)?.blur()
        await Promise.resolve()
    })
    return tip
}

describe('a long label', () => {
    const series: TreeNode[] = [
        { id: 'a', label: 'Harbor survey of the northern coast, Norway, west approaches: Sheet 170' },
        { id: 'b', label: 'Harbor survey of the northern coast, Norway, west approaches: Sheet 95' },
    ]

    it('keeps its tail apart with cut="middle", the query marked on both sides', async () => {
        const at = await mount(<Tree nodes={series} label="Pages" cut="middle" query="he" />)
        const row = rowOf(at, 'a')
        const tail = row?.querySelector('span.whitespace-pre')
        expect(tail?.textContent).toBe(': Sheet 170')
        expect(tail?.querySelectorAll('mark')).toHaveLength(1)
        expect(row?.querySelectorAll('mark').length).toBeGreaterThan(1)
    })

    it('cuts at the end with cut="middle" in a row too narrow to keep the whole tail beside a letter of the head', async () => {
        const narrow = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(90)
        const tailWidth = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 80, 16))
        const at = await mount(<Tree nodes={series} label="Pages" cut="middle" />)
        expect(rowOf(at, 'a')?.querySelector('span.truncate')?.textContent).toBe(series[0].label)
        narrow.mockRestore()
        tailWidth.mockRestore()
    })

    it('cuts the head with cut="middle" to the room the tail leaves it, its ellipsis right before the tail', async () => {
        const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(112)
        const tailWidth = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 32, 16))
        const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            font: '',
            measureText: (text: string) => ({ width: text.length * 8 }),
        } as unknown as CanvasRenderingContext2D)
        const at = await mount(<Tree nodes={[{ id: 'a', label: 'The Satanic Bug' }]} label="Pages" cut="middle" />)
        const row = rowOf(at, 'a')
        expect(row?.querySelector('span.truncate')?.textContent).toBe('The Sata\u2026')
        expect(row?.querySelector('span.whitespace-pre')?.textContent).toBe(' Bug')
        expect(await tipOf(row)).toBe('The Satanic Bug')
        width.mockRestore()
        tailWidth.mockRestore()
        canvas.mockRestore()
    })

    it('names a row cut short by its whole text, the cut hidden from a screen reader', async () => {
        const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(112)
        const tailWidth = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 32, 16))
        const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            font: '',
            measureText: (text: string) => ({ width: text.length * 8 }),
        } as unknown as CanvasRenderingContext2D)
        const at = await mount(<Tree nodes={[{ id: 'a', label: 'The Satanic Bug' }]} label="Pages" cut="middle" />)
        const row = rowOf(at, 'a')
        expect(row?.querySelector('.sr-only')?.textContent).toBe('The Satanic Bug')
        expect(row?.querySelector('.contents[aria-hidden="true"]')?.textContent).toBe('The Sata\u2026 Bug')
        width.mockRestore()
        tailWidth.mockRestore()
        canvas.mockRestore()
    })

    it('cuts at the end with cut="middle" where the head would keep fewer than four letters', async () => {
        const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(110)
        const tailWidth = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 80, 16))
        const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            font: '',
            measureText: (text: string) => ({ width: text.length * 8 }),
        } as unknown as CanvasRenderingContext2D)
        const at = await mount(<Tree nodes={[{ id: 'a', label: 'Schr\u00f6dinger equation' }]} label="Pages" cut="middle" />)
        expect(rowOf(at, 'a')?.querySelector('span.truncate')?.textContent).toBe('Schr\u00f6dinger equation')
        expect(rowOf(at, 'a')?.textContent).not.toContain('\u2026')
        width.mockRestore()
        tailWidth.mockRestore()
        canvas.mockRestore()
    })

    it('gives its whole text in a tooltip on keyboard focus once it is cut short', async () => {
        const wide = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(400)
        const narrow = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120)
        const at = await mount(<Tree nodes={series} label="Pages" />)
        expect(await tipOf(rowOf(at, 'b'))).toBe(series[1].label)
        expect(rowOf(at, 'b')?.querySelector('[title]')).toBeNull()
        wide.mockRestore()
        narrow.mockRestore()
    })

    it('gives its whole text in a tooltip once a mouse rests anywhere on the row', async () => {
        const wide = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(400)
        const narrow = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120)
        const at = await mount(<Tree nodes={series} label="Pages" />)
        const row = rowOf(at, 'b') as HTMLElement
        const pointer = (type: string) => Object.assign(new MouseEvent(type), { pointerType: 'mouse' })
        vi.useFakeTimers()
        act(() => row.dispatchEvent(pointer('pointerenter')))
        expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull()
        act(() => vi.advanceTimersByTime(TOOLTIP_DELAY))
        vi.useRealTimers()
        await act(async () => await Promise.resolve())
        expect(document.querySelector('[data-slot="tooltip-content"]')?.textContent).toBe(series[1].label)
        await act(async () => {
            row.dispatchEvent(pointer('pointerleave'))
            await Promise.resolve()
        })
        expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull()
        wide.mockRestore()
        narrow.mockRestore()
    })

    it('gives no tooltip to a label that fits', async () => {
        const at = await mount(<Tree nodes={series} label="Pages" />)
        expect(await tipOf(rowOf(at, 'a'))).toBeUndefined()
    })
})

const scene: TreeNode[] = [
    { id: 'camera', label: 'Main camera' },
    { id: 'sun', label: 'Sun light' },
    { id: 'water', label: 'Water' },
    { id: 'lighthouse', label: 'Lighthouse' },
    { id: 'buoys', label: 'Buoys' },
]

const click = (row: HTMLElement | null, init: MouseEventInit = {}) =>
    act(async () => row?.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init })))

describe('choosing several', () => {
    it('chooses a row alone, adds one with Cmd and a run with Shift, without checkboxes', async () => {
        const heard: string[][] = []
        let selected: string[] = []
        const draw = () => (
            <Tree
                label="Scene"
                nodes={scene}
                selectionMode="multiple"
                selectionBehavior="replace"
                selected={selected}
                onSelectedChange={(ids) => {
                    heard.push(ids)
                    selected = ids
                }}
            />
        )
        const at = await mount(draw())
        expect(at.querySelector('[data-slot="tree-check"]')).toBeNull()
        await click(rowOf(at, 'sun'))
        await rerender(draw())
        await click(rowOf(at, 'lighthouse'), { metaKey: true })
        await rerender(draw())
        await click(rowOf(at, 'buoys'), { shiftKey: true })
        await rerender(draw())
        await click(rowOf(at, 'camera'))
        expect(heard).toEqual([['sun'], ['sun', 'lighthouse'], ['lighthouse', 'buoys'], ['camera']])
    })

    it('flips a row with a plain press while it draws checkboxes, and adds a run with Shift', async () => {
        const heard: string[][] = []
        let selected: string[] = ['camera']
        const draw = () => (
            <Tree
                label="Scene"
                nodes={scene}
                selectionMode="multiple"
                selected={selected}
                onSelectedChange={(ids) => {
                    heard.push(ids)
                    selected = ids
                }}
            />
        )
        const at = await mount(draw())
        await click(rowOf(at, 'water'))
        await rerender(draw())
        await click(rowOf(at, 'buoys'), { shiftKey: true })
        expect(heard).toEqual([
            ['camera', 'water'],
            ['camera', 'water', 'lighthouse', 'buoys'],
        ])
    })

    it('extends the run with Shift and the arrows', async () => {
        const heard: string[][] = []
        let selected: string[] = []
        const draw = () => (
            <Tree
                label="Scene"
                nodes={scene}
                selectionMode="multiple"
                selectionBehavior="replace"
                selected={selected}
                onSelectedChange={(ids) => {
                    heard.push(ids)
                    selected = ids
                }}
            />
        )
        const at = await mount(draw())
        await click(rowOf(at, 'sun'))
        await rerender(draw())
        const key = (target: HTMLElement | null) =>
            act(async () => target?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true })))
        await act(async () => rowOf(at, 'sun')?.focus())
        await key(rowOf(at, 'sun'))
        await rerender(draw())
        await key(rowOf(at, 'water'))
        expect(heard.at(-1)).toEqual(['sun', 'water', 'lighthouse'])
    })
})

describe('renaming a row', () => {
    it('opens a field on a double-click; Enter keeps the name and Escape drops it', async () => {
        const onRename = vi.fn()
        const at = await mount(<Tree label="Scene" nodes={scene} onRename={onRename} />)
        await act(async () => rowOf(at, 'water')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))
        let field = at.querySelector<HTMLInputElement>('input[aria-label="Rename Water"]')
        expect(field?.value).toBe('Water')
        await act(async () => {
            if (field !== null) field.value = 'Sea'
            field?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        })
        expect(onRename).toHaveBeenCalledWith('water', 'Sea')
        expect(at.querySelector('input')).toBeNull()

        await act(async () => rowOf(at, 'sun')?.focus())
        await act(async () => rowOf(at, 'sun')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true })))
        field = at.querySelector<HTMLInputElement>('input[aria-label="Rename Sun light"]')
        expect(field).not.toBeNull()
        await act(async () => {
            if (field !== null) field.value = 'Moon'
            field?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        })
        expect(onRename).toHaveBeenCalledTimes(1)
        expect(at.querySelector('input')).toBeNull()
    })

    it('keeps the field open and says why as the name is refused', async () => {
        const onRename = vi.fn((_id: string, name: string) => (name === 'Sun light' ? 'A light has that name.' : undefined))
        const at = await mount(<Tree label="Scene" nodes={scene} onRename={onRename} />)
        await act(async () => rowOf(at, 'water')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))
        const field = at.querySelector<HTMLInputElement>('input[aria-label="Rename Water"]')
        await act(async () => {
            if (field !== null) field.value = 'Sun light'
            field?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        })
        expect(at.querySelector('input')?.getAttribute('aria-invalid')).toBe('true')
        expect(at.querySelector('[role="alert"]')?.textContent).toBe('A light has that name.')
        await act(async () => {
            if (field !== null) field.value = 'Sea'
            field?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        })
        expect(onRename).toHaveBeenLastCalledWith('water', 'Sea')
        expect(at.querySelector('input')).toBeNull()
    })

    it('opens the field from a menu item that calls its row rename', async () => {
        let start: (() => void) | undefined
        const at = await mount(
            <Tree
                label="Scene"
                nodes={scene}
                onRename={() => undefined}
                actions={(node, row) => {
                    if (node.id === 'water') start = row.rename
                    return [{ id: 'rename', label: 'Rename', onSelect: row.rename }]
                }}
            />,
        )
        await act(async () => start?.())
        expect(at.querySelector('input[aria-label="Rename Water"]')).not.toBeNull()
    })

    it('leaves a row that is not renamable as it is', async () => {
        const fixed = scene.map((node) => (node.id === 'water' ? { ...node, renamable: false } : node))
        const at = await mount(<Tree label="Scene" nodes={fixed} onRename={() => undefined} />)
        await act(async () => rowOf(at, 'water')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))
        expect(at.querySelector('input')).toBeNull()
    })
})

describe('row toggles', () => {
    it('presses a toggle without choosing the row, and marks it pressed while set', async () => {
        const onSelectedChange = vi.fn()
        const onValueChange = vi.fn()
        const hidden = new Set(['water'])
        const at = await mount(
            <Tree
                label="Scene"
                nodes={scene}
                onSelectedChange={onSelectedChange}
                rowToggles={[{ id: 'hidden', icon: EyeOff, label: 'Hide', value: (node) => hidden.has(node.id), onValueChange }]}
            />,
        )
        const toggle = rowOf(at, 'water')?.querySelector<HTMLElement>('[data-slot="tree-toggle"]')
        expect(toggle?.getAttribute('aria-pressed')).toBe('true')
        expect(rowOf(at, 'sun')?.querySelector('[data-slot="tree-toggle"]')?.getAttribute('aria-pressed')).toBe('false')
        await click(toggle ?? null)
        expect(onValueChange).toHaveBeenCalledWith(scene[2], false)
        expect(onSelectedChange).not.toHaveBeenCalled()
    })

    it("puts the focused row's toggles in the tab order, and a key on one does not choose the row", async () => {
        const onSelectedChange = vi.fn()
        const at = await mount(
            <Tree
                label="Scene"
                nodes={scene}
                onSelectedChange={onSelectedChange}
                rowToggles={[{ id: 'hidden', icon: EyeOff, label: 'Hide', value: () => false, onValueChange: vi.fn() }]}
            />,
        )
        const toggleOf = (id: string) => rowOf(at, id)?.querySelector<HTMLElement>('[data-slot="tree-toggle"]')
        await act(async () => rowOf(at, 'water')?.focus())
        expect(toggleOf('water')?.tabIndex).toBe(0)
        expect(toggleOf('sun')?.tabIndex).toBe(-1)
        await act(async () => toggleOf('water')?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })))
        expect(onSelectedChange).not.toHaveBeenCalled()
    })
})
