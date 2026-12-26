'use client'

import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react'

import { parseStored, readStored, storedKey, subscribeStored, writeStored, type StoredOptions } from '../lib/stored'

export { createStore, setStoredPrefix } from './use-stored.shared'

export { type Store, type StoredOptions } from '../lib/stored'

/**
 * State that stays in `localStorage` as JSON under `key`, so it is still there after a reload.
 * Examples are the width of a panel, a folded section, or a chosen tab.
 *
 * - The value is `initial` when nothing is stored, when the stored text does not parse, or when
 *   `check` refuses it.
 * - `normalize` repairs a stored value, such as a width that is larger than the space available
 *   now.
 * - When the storage is missing or refused, the value stays in memory.
 * - The value follows each change under the same key: from another `useStored` in the page, from a
 *   store made by `createStore` with that key, or from another tab.
 *
 * The key gets the prefix of the app, which `setStoredPrefix('tidevann.')` sets one time, or
 * `prefix` here. The setter takes a value or a function of the current one. `reset` removes the
 * stored value, so that `initial` shows again.
 *
 * Do not use it for secrets. The value is plain text that any script on the page can read. Thus
 * never put a token, a password or a key in it.
 */
export function useStored<V>(
    key: string,
    initial: V,
    { prefix, check, normalize }: StoredOptions<V> = {},
): [V, (next: V | ((current: V) => V)) => void, () => void] {
    const full = storedKey(key, prefix)
    const subscribe = useCallback((listener: () => void) => subscribeStored(full, listener), [full])
    const raw = useSyncExternalStore(
        subscribe,
        () => readStored(full),
        () => null,
    )
    const first = useRef({ initial, check, normalize })
    const value = useMemo(() => parseStored(raw, first.current.initial, first.current.check, first.current.normalize), [raw])
    const set = useCallback(
        (next: V | ((current: V) => V)) => {
            const current = parseStored(readStored(full), first.current.initial, first.current.check, first.current.normalize)
            const value = typeof next === 'function' ? (next as (current: V) => V)(current) : next
            writeStored(full, JSON.stringify(value))
        },
        [full],
    )
    const reset = useCallback(() => writeStored(full, null), [full])
    return [value, set, reset]
}
