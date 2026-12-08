import type { CloseReason } from './use-busy-release'

/**
 * The wait a busy part holds for before it offers a way out: told when the work starts and when it
 * settles, it says `released` once the work has run `wait` ms, and starts over with each spell of
 * work. Nothing it does cancels the work.
 */
export function releaser(wait: number, onChange: (released: boolean) => void) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const clear = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = undefined
    }
    return {
        busy: (now: boolean) => {
            clear()
            onChange(false)
            if (now) timer = setTimeout(() => onChange(true), wait)
        },
        stop: clear,
    }
}

/** The reasons that let a released part go: Escape, the system's back gesture, and the part's own close. */
const WAYS_OUT = new Set(['escape-key', 'close-watcher', 'close-press'])

/**
 * Whether a request to close is heeded: always while nothing runs; while work runs, only once it
 * has been released, and then only by Escape or the part's own close, never by a press outside.
 */
export function letsGo(busy: boolean, released: boolean, reason: CloseReason): boolean {
    if (!busy) return true
    return released && reason !== undefined && WAYS_OUT.has(reason)
}

/**
 * What a request to close does to a part that may be busy: `closed` with nothing running, `held`
 * while work runs and the request is not heeded, `let go` once it is, the work left to settle.
 */
export function closing(busy: boolean, released: boolean, reason: CloseReason): 'closed' | 'held' | 'let go' {
    if (!busy) return 'closed'
    return letsGo(busy, released, reason) ? 'let go' : 'held'
}
