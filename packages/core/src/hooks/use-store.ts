'use client'

import { useCallback, useRef, useSyncExternalStore } from 'react'

import type { Store } from '../lib/stored'

export { createStore } from './use-store.shared'

export { type Store } from '../lib/stored'

/** The value of a store in a component, which renders again on each change. */
export function useStore<V>(store: Store<V>): V {
    return useSyncExternalStore(store.subscribe, store.get, store.getServer ?? store.get)
}

/**
 * One fact from a store. The component renders again only when that fact changes. Thus a store that
 * changes often (the position of a player, four times a second) does not affect the components that
 * read another fact. The hook compares the fact with `Object.is`. Thus `select` must return one
 * value (a number, a string, an object that the store already holds), and never a new object for
 * each call. `select` can change between renders, such as when it reads another id.
 */
export function useStoreValue<V, S>(store: Store<V>, select: (value: V) => S): S {
    const held = useRef<{ from: V; select: (value: V) => S; value: S } | null>(null)
    const factOf = useCallback(
        (value: V) => {
            // Another `select` reads another fact, also from the same value.
            if (held.current !== null && held.current.select === select && Object.is(held.current.from, value)) return held.current.value
            const fact = select(value)
            const kept = held.current !== null && Object.is(held.current.value, fact) ? held.current.value : fact
            held.current = { from: value, select, value: kept }
            return kept
        },
        [select],
    )
    const snapshot = useCallback(() => factOf(store.get()), [factOf, store])
    const server = useCallback(() => factOf((store.getServer ?? store.get)()), [factOf, store])
    return useSyncExternalStore(store.subscribe, snapshot, server)
}
