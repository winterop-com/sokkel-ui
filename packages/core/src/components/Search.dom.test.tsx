// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { useSearch, type SearchAnswer } from '../hooks/use-search'
import type { SearchGroup, SearchSource } from '../lib/search'
import { Search, type SearchProps } from './Search'
import { Popover, PopoverTrigger } from './ui/popover'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const JOBS: SearchGroup = {
    kind: 'jobs',
    title: 'Jobs',
    results: [
        { id: 'nightly-export', title: 'nightly-export' },
        { id: 'sync-inventory', title: 'sync-inventory' },
    ],
}
const PEOPLE: SearchGroup = { kind: 'people', title: 'People', results: [{ id: 'ada', title: 'ada' }] }

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    // Base UI's popover, which a page fetches after its first paint, is here before a test types, as it is before a person does.
    mount(
        <Popover>
            <PopoverTrigger>harbor</PopoverTrigger>
        </Popover>,
    )
    await act(async () => {
        await import('./ui/popover-engine')
        await new Promise((done) => setTimeout(done, 30))
    })
    // The real trigger carries the id Base UI gives it; the stand-in has none.
    await vi.waitFor(() => expect(document.querySelector('button')?.id).toBeTruthy())
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
    document.body.innerHTML = ''
    vi.useRealTimers()
})

function mount(element: React.ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(element))
}

/**
 * Types into an input the way a person does, through the setter React listens behind. Awaited, so the
 * list it opens is placed, which floating-ui does in a promise, inside act.
 */
async function type(input: HTMLInputElement, text: string) {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')?.set
    await act(async () => {
        setter?.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
}

async function press(input: HTMLElement, key: string) {
    await act(async () => {
        input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    })
}

const field = () => document.querySelector<HTMLInputElement>('input[role="combobox"]')!
const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')]
const highlightedText = () => options().find((option) => option.getAttribute('aria-selected') === 'true')?.textContent ?? null

/** Lets a promise the search gave settle, and React draw what it brought. */
async function settle() {
    await act(async () => {
        await Promise.resolve()
    })
}

function search(props: Partial<SearchProps> = {}) {
    const onOpen = vi.fn()
    const source = vi.fn<SearchSource>(() => [JOBS, PEOPLE])
    mount(<Search search={source} onOpen={onOpen} debounce={0} {...props} />)
    return { onOpen, source }
}

describe('Search', () => {
    it('asks nothing and lists nothing until something is typed', async () => {
        const { source } = search()
        expect(source).not.toHaveBeenCalled()
        expect(field().getAttribute('aria-expanded')).toBe('false')
        expect(options()).toHaveLength(0)
    })

    it('asks the app with the trimmed query once typed, and lists its results highlighted from the first', async () => {
        const { source } = search()
        await type(field(), '  export ')
        expect(source).toHaveBeenLastCalledWith('export', expect.any(AbortSignal))
        expect(field().getAttribute('aria-expanded')).toBe('true')
        expect(options().map((option) => option.textContent)).toEqual(['nightly-export', 'sync-inventory', 'ada'])
        expect(highlightedText()).toBe('nightly-export')
    })

    it('moves the highlight with the arrows, Home and End, stopping at the ends', async () => {
        search()
        await type(field(), 'a')
        await press(field(), 'ArrowDown')
        expect(highlightedText()).toBe('sync-inventory')
        await press(field(), 'End')
        expect(highlightedText()).toBe('ada')
        await press(field(), 'ArrowDown')
        expect(highlightedText()).toBe('ada')
        await press(field(), 'Home')
        expect(highlightedText()).toBe('nightly-export')
        await press(field(), 'ArrowUp')
        expect(highlightedText()).toBe('nightly-export')
        expect(field().getAttribute('aria-activedescendant')).toBe(options()[0].id)
    })

    it('opens the highlighted result with Enter, with its group, and closes the list', async () => {
        const { onOpen } = search()
        await type(field(), 'a')
        await press(field(), 'End')
        await press(field(), 'Enter')
        expect(onOpen).toHaveBeenCalledTimes(1)
        expect(onOpen).toHaveBeenCalledWith(PEOPLE.results[0], PEOPLE)
        expect(field().getAttribute('aria-expanded')).toBe('false')
    })

    it('opens a result pressed in the list', async () => {
        const { onOpen } = search()
        await type(field(), 'a')
        act(() => options()[1].click())
        expect(onOpen).toHaveBeenCalledWith(JOBS.results[1], JOBS)
    })

    it('closes on Escape keeping the query, and on the down arrow opens again, asking anew as closing let the results go', async () => {
        const { source } = search()
        await type(field(), 'export')
        const asked = source.mock.calls.length
        await press(field(), 'Escape')
        expect(field().getAttribute('aria-expanded')).toBe('false')
        expect(field().value).toBe('export')
        await press(field(), 'ArrowDown')
        expect(field().getAttribute('aria-expanded')).toBe('true')
        expect(options()).toHaveLength(3)
        expect(source.mock.calls.length).toBe(asked + 1)
    })

    it('ends the list in the way to the results page, which Enter takes from there', async () => {
        const onSeeAll = vi.fn()
        const { onOpen } = search({ onSeeAll })
        await type(field(), 'export ')
        await press(field(), 'End')
        await press(field(), 'Enter')
        expect(onOpen).not.toHaveBeenCalled()
        expect(onSeeAll).toHaveBeenCalledWith('export')
    })

    it('asks nothing below the least query, and says how many characters it needs', async () => {
        const { source } = search({ minQuery: 3 })
        await type(field(), 'ex')
        expect(source).not.toHaveBeenCalled()
        expect(document.querySelector('[role="status"]')?.textContent).toBe('Type 3 characters or more to search.')
        await type(field(), 'exp')
        expect(source).toHaveBeenCalledTimes(1)
    })

    it('says nothing matches when the app finds nothing', async () => {
        search({ search: () => [] })
        await type(field(), 'larkspur')
        expect(options()).toHaveLength(0)
        expect(document.body.textContent).toContain('Nothing matches “larkspur”.')
    })

    it('keeps the last results out of reach while the next answer comes, and lists the new ones once it does', async () => {
        let answer: ((groups: readonly SearchGroup[]) => void) | undefined
        const { onOpen } = search({
            search: (query) => (query === 'a' ? [JOBS] : new Promise((done) => (answer = done))),
        })
        await type(field(), 'a')
        expect(options()).toHaveLength(2)
        await type(field(), 'ad')
        // The earlier results stay drawn, but none is an option to choose.
        expect(document.body.textContent).toContain('nightly-export')
        expect(highlightedText()).toBeNull()
        await press(field(), 'Enter')
        expect(onOpen).not.toHaveBeenCalled()
        answer?.([PEOPLE])
        await settle()
        expect(options().map((option) => option.textContent)).toEqual(['ada'])
        await press(field(), 'Enter')
        expect(onOpen).toHaveBeenCalledWith(PEOPLE.results[0], PEOPLE)
    })

    it('says a failed search failed, and Retry asks it again', async () => {
        let fail = true
        const source = vi.fn<SearchSource>(() => (fail ? Promise.reject(new Error('down')) : [JOBS]))
        search({ search: source })
        await type(field(), 'export')
        await settle()
        expect(document.querySelector('[role="alert"]')?.textContent).toBe('The search did not answer.')
        // A listbox holds only options and groups.
        expect(document.querySelector('[role="listbox"] [role="alert"]')).toBeNull()
        expect(highlightedText()).toBe('Retry')
        fail = false
        await press(field(), 'Enter')
        await settle()
        expect(source).toHaveBeenCalledTimes(2)
        expect(options().map((option) => option.textContent)).toEqual(['nightly-export', 'sync-inventory'])
    })

    it('counts the way to all results among the options of the list, which it stands under', async () => {
        search({ onSeeAll: () => undefined })
        await type(field(), 'a')
        const list = document.querySelector('[role="listbox"]')
        const last = options().at(-1)
        expect(list?.contains(last ?? null)).toBe(false)
        expect(list?.getAttribute('aria-owns')).toBe(last?.id)
    })

    it('holds the query and the open list from outside when given', async () => {
        const onQueryChange = vi.fn()
        const onOpenChange = vi.fn()
        search({ query: 'export', onQueryChange, open: false, onOpenChange })
        await type(field(), 'exports')
        expect(onQueryChange).toHaveBeenCalledWith('exports')
        expect(onOpenChange).toHaveBeenCalledWith(true)
        // Held from outside, neither changes until the app says so.
        expect(field().value).toBe('export')
        expect(field().getAttribute('aria-expanded')).toBe('false')
    })
})

describe('useSearch', () => {
    let seen: SearchAnswer | undefined

    function Probe({ source, query, debounce, enabled }: { source: SearchSource; query: string; debounce?: number; enabled?: boolean }) {
        seen = useSearch(source, query, { debounce, enabled })
        return null
    }

    it('asks the first query at once and a changed one only after a pause in typing', async () => {
        vi.useFakeTimers()
        const source = vi.fn<SearchSource>(() => [JOBS])
        mount(<Probe source={source} query="e" />)
        expect(source).toHaveBeenCalledTimes(1)
        expect(seen?.state).toBe('done')
        act(() => root?.render(<Probe source={source} query="ex" />))
        act(() => root?.render(<Probe source={source} query="exp" />))
        expect(source).toHaveBeenCalledTimes(1)
        expect(seen?.state).toBe('loading')
        act(() => vi.advanceTimersByTime(150))
        expect(source).toHaveBeenCalledTimes(2)
        expect(source).toHaveBeenLastCalledWith('exp', expect.any(AbortSignal))
        expect(seen?.state).toBe('done')
    })

    it('aborts an older ask and drops its answer once a newer one is asked', async () => {
        const answers: ((groups: readonly SearchGroup[]) => void)[] = []
        const signals: AbortSignal[] = []
        const source: SearchSource = (_, signal) => {
            signals.push(signal)
            return new Promise((done) => answers.push(done))
        }
        mount(<Probe source={source} query="a" debounce={0} />)
        act(() => root?.render(<Probe source={source} query="ad" debounce={0} />))
        expect(signals[0].aborted).toBe(true)
        answers[1]([PEOPLE])
        await settle()
        answers[0]([JOBS])
        await settle()
        expect(seen?.query).toBe('ad')
        expect(seen?.groups).toEqual([PEOPLE])
    })

    it('lets its results go once closed, and asks nothing while closed', async () => {
        const source = vi.fn<SearchSource>(() => [JOBS])
        mount(<Probe source={source} query="export" debounce={0} />)
        expect(seen?.groups).toEqual([JOBS])
        act(() => root?.render(<Probe source={source} query="exports" debounce={0} enabled={false} />))
        expect(seen?.state).toBe('idle')
        expect(seen?.groups).toEqual([])
        expect(source).toHaveBeenCalledTimes(1)
    })

    it('says a thrown search failed with its message, and asks again on retry', async () => {
        let fail = true
        const source = vi.fn<SearchSource>(() => {
            if (fail) throw new Error('down')
            return [JOBS]
        })
        mount(<Probe source={source} query="export" />)
        expect(seen?.state).toBe('failed')
        expect(seen?.state === 'failed' && seen.reason).toBe('down')
        fail = false
        act(() => seen?.retry())
        expect(source).toHaveBeenCalledTimes(2)
        expect(seen?.state).toBe('done')
    })
})
