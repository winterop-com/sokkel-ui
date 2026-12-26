'use client'

import { useMemo, useSyncExternalStore } from 'react'

import { hashHref, navigate, readHash, type HashLocation, type HashParams } from './use-hash-route.shared'

export { hashHref, navigate, readHash, type HashLocation, type HashParams } from './use-hash-route.shared'

/** The current route from the hash of the location, with functions to link to another route and to go to it. */
export interface HashRoute extends HashLocation {
    /** The href of a route, for a link. */
    href: (path: string, params?: HashParams) => string
    /** Goes to a route. `replace` replaces the current entry in the history. */
    navigate: (path: string, params?: HashParams, options?: { replace?: boolean }) => void
}

const subscribe = (change: () => void) => {
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
}

/**
 * The hash route, for an app without its own router. For `#/tasks/today?state=open`, the path is
 * `['tasks', 'today']` and the params are `{ state: 'open' }`. On a server, and in the first render
 * after it, the route is empty.
 */
export function useHashRoute(): HashRoute {
    const hash = useSyncExternalStore(
        subscribe,
        () => window.location.hash,
        () => '',
    )
    return useMemo(() => ({ ...readHash(hash), href: hashHref, navigate }), [hash])
}
