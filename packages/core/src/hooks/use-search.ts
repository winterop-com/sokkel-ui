'use client'

import { useEffect, useRef, useState } from 'react'

import { WAIT_SHOWN } from '../lib/durations'
import { SEARCH_IDLE, searchFor, type SearchSource, type SearchState } from '../lib/search'
import { useBusyRelease } from './use-busy-release'

/**
 * The state of a search, with `retry` to send its query again after a failure. `slow` is true when
 * the query waited `wait-shown` for its results, and a list then shows the wait.
 */
export type SearchAnswer = SearchState & { retry: () => void; slow: boolean }

/**
 * Runs the `search` of an app for a query and keeps its state. The hook sends the first query
 * immediately, and each change after a pause in the typing (`debounce`). With 0, it sends each
 * change immediately. If the results are available immediately, there is no wait. The hook drops
 * older results and aborts their signal.
 *
 * The results belong to their query. While the next query waits, the last results stay, but only as
 * stale (`loading`). A failure keeps no results. An empty query or a closed list (`enabled` false)
 * drops them, so the next query starts without results.
 *
 * `slow` becomes true when a query waited `wait-shown` (`WAIT_SHOWN`). Thus a list shows that it
 * searches, or dims the stale results, only for a wait that is long enough to see (`searchWait`).
 * `retry` sends the query again immediately. Below `minQuery` characters, or while `enabled` is
 * false, the hook sends nothing.
 */
export function useSearch(
    search: SearchSource | undefined,
    query: string,
    { debounce = 150, minQuery = 1, enabled = true }: { debounce?: number; minQuery?: number; enabled?: boolean } = {},
): SearchAnswer {
    const [held, setHeld] = useState(SEARCH_IDLE)
    const [tries, setTries] = useState(0)
    const searchRef = useRef(search)
    const asked = useRef(-1)
    useEffect(() => {
        searchRef.current = search
    }, [search])

    const trimmed = query.trim()
    const active = enabled && search !== undefined && trimmed.length >= minQuery

    useEffect(() => {
        if (!active) {
            asked.current = -1
            // Emptied or closed, the search lets its results go, so a query after it starts from nothing.
            return setHeld(SEARCH_IDLE)
        }
        const controller = new AbortController()
        const land = (next: SearchState) => {
            if (!controller.signal.aborted) setHeld(next)
        }
        const fail = (reason: unknown) =>
            land({ state: 'failed', query: trimmed, groups: [], reason: reason instanceof Error ? reason.message : String(reason) })
        const done = (groups: SearchState['groups']) => land({ state: 'done', query: trimmed, groups })
        const ask = () => {
            const source = searchRef.current
            if (source === undefined) return
            setHeld((last) => searchFor(last, trimmed, true))
            try {
                const given = source(trimmed, controller.signal)
                if (given instanceof Promise) given.then(done, fail)
                else done(given)
            } catch (reason) {
                fail(reason)
            }
        }
        // The first query, one asked again and every one with no pause go at once; a changed one after a pause in typing.
        const now = asked.current !== tries || debounce <= 0
        asked.current = tries
        if (now) ask()
        const timer = now ? undefined : setTimeout(ask, debounce)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [active, trimmed, debounce, tries])

    const state = active ? searchFor(held, trimmed) : SEARCH_IDLE
    // Timed as a busy part's wait: from the first moment without the query's answer, across keys typed meanwhile.
    const slow = useBusyRelease(state.state === 'loading', WAIT_SHOWN)
    return { ...state, slow, retry: () => setTries((count) => count + 1) }
}
