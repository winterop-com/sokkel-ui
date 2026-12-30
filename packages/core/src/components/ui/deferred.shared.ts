import type { FocusEvent } from 'react'

/**
 * Parts that load one time and that every later part shares. They are undefined until they arrive,
 * and the next request tries a failed load again.
 */
export interface Fetched<T> {
    load: () => void
    /** Loads the parts, and answers when they are here or the load has failed. */
    settled: () => Promise<void>
    get: () => T | undefined
    subscribe: (listener: () => void) => () => void
}

export function fetched<T>(fetch: () => Promise<T>): Fetched<T> {
    let loading: Promise<void> | undefined
    let loaded: T | undefined
    const listeners = new Set<() => void>()
    const settled = () =>
        (loading ??= fetch().then(
            (parts) => {
                loaded = parts
                for (const listener of listeners) listener()
            },
            () => {
                loading = undefined
            },
        ))
    return {
        load: () => void settled(),
        settled,
        get: () => loaded,
        subscribe: (listener) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
    }
}

/**
 * What the user did on a stand-in trigger before the parts arrived, to repeat it on the real
 * trigger. It is the focus, a press that opens the popup, or a right-click at a point. The root
 * keeps it, because the root stays when the real trigger replaces the stand-in.
 */
export interface Missed {
    focus: boolean
    press: boolean
    point?: { x: number; y: number }
    disabled: boolean
}

/** Keeps the focus of the stand-in in the record. A blur waits a moment, because the removal of the stand-in also causes a blur. */
export function focusHandlers(missed: Missed | undefined, load: () => void) {
    return {
        onFocus: (event: FocusEvent) => {
            if (missed !== undefined && event.target === event.currentTarget) missed.focus = true
            load()
        },
        onBlur: (event: FocusEvent) => {
            if (missed === undefined || event.target !== event.currentTarget) return
            queueMicrotask(() => {
                missed.focus = false
            })
        },
    }
}
