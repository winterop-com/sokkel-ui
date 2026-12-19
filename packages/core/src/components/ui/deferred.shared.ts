import type { FocusEvent } from 'react'

/** Parts fetched once and shared by every part after: undefined until they arrive, a failed fetch tried again on the next ask. */
export interface Fetched<T> {
    load: () => void
    get: () => T | undefined
    subscribe: (listener: () => void) => () => void
}

export function fetched<T>(fetch: () => Promise<T>): Fetched<T> {
    let loading: Promise<void> | undefined
    let loaded: T | undefined
    const listeners = new Set<() => void>()
    return {
        load: () => {
            loading ??= fetch().then(
                (parts) => {
                    loaded = parts
                    for (const listener of listeners) listener()
                },
                () => {
                    loading = undefined
                },
            )
        },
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
 * What a stand-in trigger was given before the parts arrived, done again on the real trigger: the
 * focus it held, a press that opens it, a right click at a point. Held by the root, which outlives
 * the swap from stand-in to real trigger.
 */
export interface Missed {
    focus: boolean
    press: boolean
    point?: { x: number; y: number }
    disabled: boolean
}

/** Keeps the stand-in's focus in the record; a blur waits a beat, as the swap's removal blurs it too. */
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
