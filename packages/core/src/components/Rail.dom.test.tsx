// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Folder, FolderOpen } from 'lucide-react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Rail, unfoldReached, type RailGroup } from './Rail'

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

/** Two projects, each a parent of its runs and files; `shown` is the active entry's id. */
function groups(shown: string): RailGroup[] {
    const project = (id: string) => ({
        id,
        label: id,
        href: `#/${id}`,
        active: shown === id,
        entries: ['runs', 'files'].map((page) => ({
            id: `${id}-${page}`,
            label: page,
            href: `#/${id}/${page}`,
            active: shown === `${id}-${page}`,
        })),
    })
    return [
        { id: 'top', entries: [{ id: 'home', label: 'Home', href: '#/', active: shown === 'home' }] },
        { id: 'projects', title: 'Projects', entries: [project('harbor'), project('juniper')] },
    ]
}

function draw(shown: string, held?: { expanded: string[]; onExpandedChange: (ids: string[]) => void }) {
    const rail = <Rail name="Tidevann" groups={groups(shown)} {...held} />
    if (root === undefined) {
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
    }
    const made = root
    act(() => made.render(rail))
}

/** The parents whose entries are shown. */
function open(): string[] {
    return [...(host?.querySelectorAll('[data-rail-children]:not([hidden])') ?? [])].map((group) => group.getAttribute('aria-label') ?? '')
}

describe('unfoldReached', () => {
    it('adds a parent reached now and not before, unless it is unfolded already', () => {
        expect(unfoldReached(['harbor'], [], ['juniper'])).toEqual(['harbor', 'juniper'])
        const same = ['harbor']
        expect(unfoldReached(same, [], ['harbor'])).toBe(same)
        expect(unfoldReached(same, ['juniper'], ['juniper'])).toBe(same)
    })
})

describe('a rail whose active entry moves', () => {
    it('unfolds a parent the active entry moves into after it mounts, and leaves the others as they were', () => {
        draw('home')
        expect(open()).toEqual([])
        draw('harbor-runs')
        expect(open()).toEqual(['harbor'])
        draw('juniper')
        expect(open()).toEqual(['harbor', 'juniper'])
    })

    it('tells the app holding the unfolded parents of one the active entry reached', () => {
        const heard = vi.fn()
        draw('home', { expanded: [], onExpandedChange: heard })
        expect(heard).not.toHaveBeenCalled()
        draw('juniper-files', { expanded: [], onExpandedChange: heard })
        expect(heard).toHaveBeenCalledWith(['juniper'])
    })
})

describe('a parent with an open icon', () => {
    it('folds and unfolds from its icon when it has a page of its own', () => {
        host = document.createElement('div')
        document.body.append(host)
        root = createRoot(host)
        const made = root
        const things: RailGroup[] = [
            {
                id: 'projects',
                entries: [
                    {
                        id: 'harbor',
                        label: 'harbor',
                        icon: Folder,
                        openIcon: FolderOpen,
                        href: '#/harbor',
                        entries: [{ id: 'export', label: 'nightly-export', href: '#/export' }],
                    },
                ],
            },
        ]
        act(() => made.render(<Rail name="Tidevann" groups={things} />))
        const fold = host.querySelector<HTMLButtonElement>('button[aria-label="harbor"]')
        expect(fold?.querySelector('.lucide-folder')).not.toBeNull()
        act(() => fold?.click())
        expect(open()).toEqual(['harbor'])
        expect(fold?.querySelector('.lucide-folder-open')).not.toBeNull()
        act(() => fold?.click())
        expect(open()).toEqual([])
    })
})

describe('the place shown', () => {
    const ROW = 30
    const VIEW = 90

    /** Gives the places a height of three rows, and each row its position in the scrolled list. */
    function layout() {
        const rows = () => [...(host?.querySelectorAll('[data-rail-places] :is(a, button)') ?? [])]
        const list = () => host?.querySelector('[data-rail-places]') as HTMLElement
        vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(VIEW)
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
            if (this.hasAttribute('data-rail-places')) return new DOMRect(0, 0, 200, VIEW)
            const row = this.matches('a, button') ? this : this.querySelector('a, button')
            return new DOMRect(0, rows().indexOf(row as Element) * ROW - list().scrollTop, 200, ROW)
        })
        return list
    }

    afterEach(() => vi.restoreAllMocks())

    it('comes into view when it changes, and stays where a person scrolls it', () => {
        const list = layout()
        draw('home')
        expect(list().scrollTop).toBe(0)
        draw('juniper-files')
        const shown = host?.querySelector('[aria-current="page"]')?.getBoundingClientRect()
        expect(shown?.top).toBeGreaterThanOrEqual(0)
        expect(shown?.bottom).toBeLessThanOrEqual(VIEW)
        expect(list().scrollTop).toBeGreaterThan(0)
        list().scrollTop = 0
        draw('juniper-files')
        expect(list().scrollTop).toBe(0)
    })

    it('does not move when the new place is in view already', () => {
        const list = layout()
        draw('home')
        draw('harbor')
        expect(list().scrollTop).toBe(0)
    })

    it('is its parent while an app keeps the parent folded, and moves no more when a person unfolds it', () => {
        const list = layout()
        const held = { expanded: ['harbor'], onExpandedChange: () => undefined }
        draw('home', held)
        draw('juniper-files', held)
        const at = list().scrollTop
        expect(at).toBeGreaterThan(0)
        const fold = [...(host?.querySelectorAll<HTMLElement>('button[aria-expanded="false"]') ?? [])].at(-1)
        act(() => fold?.click())
        draw('juniper-files', { ...held, expanded: ['harbor', 'juniper'] })
        expect(list().scrollTop).toBe(at)
    })
})
