// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { AsyncSelect, type AsyncLoad, type AsyncPage } from './AsyncSelect'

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
    for (let round = 0; round < 4; round++) await act(async () => new Promise((done) => setTimeout(done, 20)))
    return host
}

interface Job {
    id: string
}

const select = (load: AsyncLoad<Job>) => (
    <AsyncSelect<Job>
        load={load}
        itemKey={(job) => job.id}
        itemLabel={(job) => job.id}
        value={null}
        onValueChange={() => undefined}
        defaultOpen
        debounce={0}
    />
)

// Not async functions: each throws in the call, before it gives a promise.
describe('a load that throws at once', () => {
    it('says that the search did not answer', async () => {
        const load = vi.fn<AsyncLoad<Job>>((): Promise<AsyncPage<Job>> => {
            throw new Error('No token')
        })
        await mount(select(load))
        expect(load).toHaveBeenCalledTimes(1)
        expect(document.body.textContent).toContain('The search did not answer.')
    })

    it('keeps the first page when the load of the next page throws', async () => {
        const load = vi.fn<AsyncLoad<Job>>((_query, _signal, cursor): Promise<AsyncPage<Job>> => {
            if (cursor !== undefined) throw new Error('No token')
            return Promise.resolve({ items: [{ id: 'nightly-export' }, { id: 'sync-inventory' }], next: 'page-2' })
        })
        const at = await mount(select(load))
        expect(load).toHaveBeenCalledTimes(2)
        expect(at.isConnected).toBe(true)
        expect([...document.querySelectorAll('[role="option"]')].map((option) => option.textContent)).toEqual([
            'nightly-export',
            'sync-inventory',
        ])
    })
})
