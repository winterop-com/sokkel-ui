/**
 * Values in `localStorage` by key. They are safe when the storage is missing or refused (a private
 * window, blocked site data). A value that cannot be stored there stays in memory until the user
 * leaves the page. Every write tells the listeners of its key in this tab. A write in another tab
 * reaches them through the `storage` event of the window. Do not store a secret: the values are plain
 * text that any script on the page can read.
 */

// What could not be kept in `localStorage`, so the value holds until the page is left.
const memory = new Map<string, string | null>()
const listeners = new Map<string, Set<() => void>>()
let prefix = ''

/** Sets the prefix of every `useStored` key, unless a key gives its own. An example is the name of the app and a dot. */
export function setStoredPrefix(next: string): void {
    prefix = next
}

/** The full key of a value: the given prefix, or that of the app, and then the key. */
export function storedKey(key: string, own?: string): string {
    return `${own ?? prefix}${key}`
}

/** The text stored under a full key, or null when there is none. */
export function readStored(key: string): string | null {
    if (memory.has(key)) return memory.get(key) ?? null
    try {
        return globalThis.localStorage?.getItem(key) ?? null
    } catch {
        return null
    }
}

/** Stores text under a full key, or removes it with null, and tells the listeners of the key. */
export function writeStored(key: string, value: string | null): void {
    try {
        if (value === null) globalThis.localStorage.removeItem(key)
        else globalThis.localStorage.setItem(key, value)
        memory.delete(key)
    } catch {
        memory.set(key, value)
    }
    notify(key)
}

function notify(key: string): void {
    for (const listener of listeners.get(key) ?? []) listener()
}

/** Removes the value in memory for a key, or for every key with null, after the storage gets it from another tab. */
export function forgetStored(key: string | null): void {
    if (key === null) memory.clear()
    else memory.delete(key)
}

function onStorage(event: StorageEvent): void {
    forgetStored(event.key)
    // A clear in another tab names no key: every value may have changed.
    if (event.key === null) for (const key of listeners.keys()) notify(key)
    else if (listeners.has(event.key)) notify(event.key)
}

/** Calls `listener` on every change to a full key, in this tab and in others. Returns the function that stops it. */
export function subscribeStored(key: string, listener: () => void): () => void {
    if (listeners.size === 0 && typeof window !== 'undefined') window.addEventListener('storage', onStorage)
    const set = listeners.get(key) ?? new Set()
    set.add(listener)
    listeners.set(key, set)
    return () => {
        set.delete(listener)
        if (set.size === 0) listeners.delete(key)
        if (listeners.size === 0 && typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
    }
}

/**
 * Reads stored text as JSON. The result is `fallback` when there is no text, when it does not parse,
 * or when `check` refuses it. Such a value can be from an older version of the app, or from an edit by
 * hand. If `check` accepts the value, `normalize` gets it, and its result replaces the value.
 */
export function parseStored<V>(raw: string | null, fallback: V, check?: (value: unknown) => boolean, normalize?: (value: V) => V): V {
    if (raw === null) return fallback
    let value: unknown
    try {
        value = JSON.parse(raw)
    } catch {
        return fallback
    }
    if (check !== undefined && !check(value)) return fallback
    return normalize === undefined ? (value as V) : normalize(value as V)
}

/** Options for a stored value. */
export interface StoredOptions<V = unknown> {
    /** The prefix before the key, in place of the one from `setStoredPrefix`. */
    prefix?: string
    /** Whether a stored value is valid. If it is not, the initial value applies. */
    check?: (value: unknown) => boolean
    /**
     * Repairs a stored value that `check` accepts. One example is a width that is limited to the space
     * available now. Another is a list without the entries that the app does not know any more. The
     * result replaces the value that is read. The stored value stays as it was until the next write.
     */
    normalize?: (value: V) => V
}

/** One value that every reader shares, with functions to read, change and watch it. */
export interface Store<V> {
    /** The value now. It is the same object until it changes. */
    get: () => V
    /** Replaces the value. If the new value is equal by `Object.is`, no listener is called. */
    set: (next: V) => void
    /** Replaces the value with the result of a function of the current one. */
    update: (change: (current: V) => V) => void
    /** Calls `listener` on every change. Returns the function that stops it. */
    subscribe: (listener: () => void) => () => void
    /**
     * The value that a server draws, and that the browser draws first over the page of a server. For a
     * stored value, it is the initial value. A store without this function uses `get` there.
     */
    getServer?: () => V
}

/**
 * A value outside React that every component shares when it reads it through `useStore` or
 * `useStoreValue`. Examples are the user who is signed in, whether the rail is folded, or the track
 * that plays.
 *
 * With `key`, the value stays in `localStorage` as JSON (under the prefix of the app). The store reads
 * it back on load, and follows a change in another tab. Without `key`, the value lasts until the user
 * leaves the page.
 */
export function createStore<V>(initial: V, { key, ...options }: StoredOptions<V> & { key?: string } = {}): Store<V> {
    const full = key === undefined ? undefined : storedKey(key, options.prefix)
    let raw = full === undefined ? null : readStored(full)
    let current = full === undefined ? initial : parseStored(raw, initial, options.check, options.normalize)
    const listeners = new Set<() => void>()
    const tell = () => {
        // A copy, so a listener that stops itself does not skip the next one.
        for (const listener of Array.from(listeners)) listener()
    }
    let stopKept: (() => void) | undefined
    // Reads the key again while nothing listens to it, since a write made elsewhere then went unheard.
    const catchUp = () => {
        if (full === undefined || stopKept !== undefined) return
        const now = readStored(full)
        if (now === raw) return
        raw = now
        current = parseStored(now, initial, options.check, options.normalize)
    }
    const set = (next: V) => {
        catchUp()
        if (Object.is(next, current)) return
        current = next
        if (full !== undefined) {
            raw = JSON.stringify(next)
            writeStored(full, raw)
        }
        tell()
    }
    return {
        get: () => {
            catchUp()
            return current
        },
        // A server has no storage, so its page shows the initial value.
        getServer: full === undefined ? undefined : () => initial,
        set,
        update: (change) => {
            catchUp()
            set(change(current))
        },
        subscribe: (listener) => {
            catchUp()
            listeners.add(listener)
            // A kept value follows writes to its key made elsewhere: another store, a hook, another tab.
            if (full !== undefined && stopKept === undefined)
                stopKept = subscribeStored(full, () => {
                    const now = readStored(full)
                    if (now === raw) return
                    raw = now
                    current = parseStored(now, initial, options.check, options.normalize)
                    tell()
                })
            return () => {
                listeners.delete(listener)
                if (listeners.size === 0) {
                    stopKept?.()
                    stopKept = undefined
                }
            }
        },
    }
}
