'use client'

import { useMemo, useSyncExternalStore } from 'react'

import { hashHref, navigate, readHash, type HashLocation, type HashParams } from './use-hash-route.shared'

export { hashHref, navigate, readHash, type HashLocation, type HashParams } from './use-hash-route.shared'

/** The route in the location's hash, followed as it changes, with the means to link to and go to another. */
export interface HashRoute extends HashLocation {
    /** The href of a route, for a link. */
    href: (path: string, params?: HashParams) => string
    /** Goes to a route; `replace` takes the current entry's place. */
    navigate: (path: string, params?: HashParams, options?: { replace?: boolean }) => void
}

const subscribe = (change: () => void) => {
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
}

/**
 * The hash route, for an app with no router of its own: `#/tasks/today?state=open` is the path
 * `['tasks', 'today']` and the params `{ state: 'open' }`. On a server, and in the first render
 * after it, the route is none.
 */
export function useHashRoute(): HashRoute {
    const hash = useSyncExternalStore(
        subscribe,
        () => window.location.hash,
        () => '',
    )
    return useMemo(() => ({ ...readHash(hash), href: hashHref, navigate }), [hash])
}
