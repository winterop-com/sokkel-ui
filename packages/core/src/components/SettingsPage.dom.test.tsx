// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { SettingsPage, type SettingsPageProps } from './SettingsPage'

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
})

const GROUPS: SettingsPageProps['groups'] = [
    {
        id: 'app',
        title: 'App',
        sections: [
            {
                id: 'general',
                label: 'General',
                settings: [
                    {
                        id: 'exports',
                        title: 'Exports folder',
                        description: 'Where a run saves its files.',
                        error: 'The folder is gone.',
                        control: <button>Choose</button>,
                    },
                    { id: 'start', title: 'Open at sign-in', control: <button>On</button> },
                ],
            },
            { id: 'account', label: 'Account', reset: false, settings: [{ id: 'name', title: 'Name', control: <button>Edit</button> }] },
        ],
    },
]

function draw(props: Partial<SettingsPageProps> = {}) {
    function Page() {
        const [active, setActive] = useState('general')
        const [search, setSearch] = useState('')
        return (
            <SettingsPage
                groups={GROUPS}
                active={active}
                onActiveChange={setActive}
                search={search}
                onSearchChange={setSearch}
                {...props}
            />
        )
    }
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(<Page />))
    return host
}
const button = (words: string) =>
    [...document.querySelectorAll('button')].find((one) => one.textContent === words || one.getAttribute('aria-label') === words)
const click = (words: string) => act(() => button(words)?.click())

describe('SettingsPage', () => {
    it('draws the shown section’s rows on a card, an error announced under its setting', () => {
        const page = draw()
        const card = page.querySelector('[data-slot="setting-card"]')
        expect(card?.querySelectorAll('[data-slot="setting-row"]')).toHaveLength(2)
        expect(card?.querySelector('[role="alert"]')?.textContent).toBe('The folder is gone.')
        click('Account')
        expect(page.querySelector('h2')?.textContent).toBe('Account')
    })

    it('draws a settings dialog’s rows with ruled', () => {
        const page = draw({ rows: 'ruled' })
        expect(page.querySelector('[data-slot="setting-card"]')).toBeNull()
        expect(page.textContent).toContain('Exports folder')
    })

    it('draws each part of a section under a heading of its own, and none without settings', () => {
        const row = (id: string) => ({ id, title: id, control: null })
        const parts = [
            { id: 'yours', title: 'Your jobs', settings: [row('sync-inventory')] },
            { id: 'shared', title: 'Shared jobs', settings: [row('nightly-export'), row('send-digest')] },
            { id: 'old', title: 'Old jobs', settings: [] },
        ]
        const section = (settings: ReturnType<typeof row>[]) => [
            { id: 'app', sections: [{ id: 'general', label: 'Jobs', settings, parts }] },
        ]
        const page = draw({ groups: section([row('limit')]) })
        const cards = () => [...page.querySelectorAll('[data-slot="setting-card"]')].map((card) => card.children.length)
        expect(cards()).toEqual([1, 1, 2])
        expect([...page.querySelectorAll('h3')].map((title) => title.textContent)).toEqual(['Your jobs', 'Shared jobs'])
        act(() => root?.unmount())
        host?.remove()
        const only = draw({ groups: section([]), rows: 'ruled' })
        expect(only.querySelectorAll('h3')).toHaveLength(2)
        expect(only.querySelectorAll('[data-slot="setting-card"]')).toHaveLength(0)
        expect(only.querySelectorAll('[data-slot="setting-row"]')).toHaveLength(3)
    })

    it('has a head and Done only where the app asks, and a head with Back inside a section', () => {
        const page = draw()
        expect(page.querySelector('h1')).toBeNull()
        expect(button('Done')).toBeUndefined()
        click('Account')
        expect(page.querySelector('h1')?.textContent).toBe('Settings')
        click('Back')
        expect(page.querySelector('h1')).toBeNull()
    })

    it('closes with Done', () => {
        const onDone = vi.fn()
        draw({ head: true, onDone })
        click('Done')
        expect(onDone).toHaveBeenCalledTimes(1)
    })

    it('puts back the shown section after asking, and none that has nothing to put back', () => {
        const onReset = vi.fn()
        draw({ onReset })
        click('Reset to defaults')
        expect(onReset).not.toHaveBeenCalled()
        click('Reset')
        expect(onReset).toHaveBeenCalledWith('general')
        click('Account')
        expect(button('Reset to defaults')).toBeUndefined()
    })

    it('says in the foot that the settings could not be kept', () => {
        const page = draw({ footError: 'The disk is full.' })
        expect([...page.querySelectorAll('[role="alert"]')].at(-1)?.textContent).toBe('The disk is full.')
        expect(page.textContent).not.toContain('Changes are saved as you make them')
    })
})
