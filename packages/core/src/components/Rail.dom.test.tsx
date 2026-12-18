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
