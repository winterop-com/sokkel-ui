import type { OverlayTracker } from './use-overlay-route'

/** Whether two routes have the same parts. */
export function same(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((part, index) => part === b[index])
}

/**
 * Follows the route of an overlay across renders, from the first route of the app. A second read of
 * the same route changes nothing, so a repeated render of React counts as one. A move to another
 * route inside the overlay counts as a new entry in the history. A move to the route before it
 * counts as Back. Thus a close goes back past every entry that the overlay added.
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
