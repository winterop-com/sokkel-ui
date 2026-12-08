import type { OverlayTracker } from './use-overlay-route'

/** Whether two routes name the same parts. */
export function same(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((part, index) => part === b[index])
}

/**
 * Follows an overlay's route across renders, from the route the app opened on. Reading the same
 * route twice changes nothing, so a render React repeats reads as one. A move to another route
 * inside the overlay counts as an entry pushed, and a move to the route before it as Back, so
 * closing goes back past every entry the overlay pushed.
 */
export function overlayTracker(overlay: string, first: readonly string[], fallback: readonly string[] = []): OverlayTracker {
    let wasOpen = first[0] === overlay
    let under = wasOpen ? fallback : first
    // Whether the page under the overlay is the entry before it in the history.
    let cameFrom = false
    // The overlay's own entries in the history, oldest first, while it is open.
    let entries: (readonly string[])[] = wasOpen ? [first] : []
    return {
        step: (route) => {
            const open = route[0] === overlay
            if (open && !wasOpen) {
                cameFrom = true
                entries = [route]
            } else if (open) {
                const top = entries[entries.length - 1]
                if (top === undefined || !same(top, route)) {
                    const before = entries[entries.length - 2]
                    if (before !== undefined && same(before, route)) entries.pop()
                    else entries.push(route)
                }
            }
            if (!open) {
                under = route
                cameFrom = false
                entries = []
            }
            wasOpen = open
            return { route: open ? under : route, open }
        },
        close: (back, replace) => {
            if (cameFrom) back(Math.max(1, entries.length))
            else replace(under)
        },
    }
}
