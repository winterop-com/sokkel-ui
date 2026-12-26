'use client'

import { useRef, useState } from 'react'
import { overlayTracker, same } from './use-overlay-route.shared'

export { overlayTracker } from './use-overlay-route.shared'

/** A route that shows as an overlay over a page: the page to draw, whether the overlay is open, and how to go back. */
export interface OverlayRoute {
    /** The page to draw. While the overlay is open, it is the page that opened it. If not, it is the route itself. */
    route: readonly string[]
    /** Whether the route of the overlay is the current one, and `close` was not called for it. */
    open: boolean
    /** Goes back to the page under the overlay. */
    close: () => void
}

/** The options of `useOverlayRoute`: the page below an overlay that a link opened, and how to go back. */
export interface OverlayRouteOptions {
    /**
     * The page below the overlay when the app starts on the route of the overlay, such as from a link. The
     * default is the root.
     */
    fallback?: readonly string[]
    /**
     * Goes back `steps` entries in the history. It is more than one when moves inside the overlay added
     * entries. The default is the browser's own `history.go`, which a hash router or a history router follows.
     */
    back?: (steps: number) => void
    /** Goes to a route in place of the current entry in the history. The default sets the hash of the location (`#/runs`). */
    replace?: (route: readonly string[]) => void
}

/** The data that `useOverlayRoute` keeps between renders. It is separate from React, so that a test does not need a page. */
export interface OverlayTracker {
    /** Reads the route of this render, and returns the page to draw and whether the overlay is open. */
    step: (route: readonly string[]) => { route: readonly string[]; open: boolean }
    /**
     * Goes back to the page below the overlay. If that page opened the overlay, this goes back in the history.
     * If not, the page replaces the overlay in the history.
     */
    close: (back: (steps: number) => void, replace: (route: readonly string[]) => void) => void
}

const historyBack = (steps: number) => window.history.go(-steps)
const replaceHash = (route: readonly string[]) => window.location.replace(`#/${route.join('/')}`)

/**
 * A route that shows as an overlay over the page that opened it, such as the Settings of an app in a
 * `SettingsDialog` on `#/settings`. Give it the route of the app as parts (`['jobs', 'nightly-export']`) and
 * the first part of the overlay's route (`settings`).
 *
 * It returns the page to draw below the overlay, whether the overlay is open, and `close`. The page is the
 * last route before the overlay, or `fallback` when the app started on the overlay.
 *
 * - `close` goes back to that page. If the page opened the overlay, `close` goes back in the history, so that
 *   Back does not open the overlay again. If a link opened the app on the overlay, the page replaces the
 *   overlay in the history.
 * - Links to the overlay continue to work, and Back closes it.
 * - A move inside the overlay that adds an entry (`settings` to `settings/theme`) is also included when
 *   `close` goes back. The hook counts every move inside as a new entry, as from a link. Thus always push a
 *   route inside an overlay, and never replace it.
 *
 * The library has no router. The hook reads the route from the app, and goes back through the history and the
 * hash, which a hash router follows. An app with a client router passes its own `back` and `replace`.
 *
 * A move back in the history takes effect later, so `open` is false immediately after `close` is called. Thus
 * the overlay does not cover the page, or block the key of the command palette, during that time.
 */
export function useOverlayRoute(
    route: readonly string[],
    overlay: string,
    { fallback = [], back = historyBack, replace = replaceHash }: OverlayRouteOptions = {},
): OverlayRoute {
    const tracker = useRef<OverlayTracker | null>(null)
    tracker.current ??= overlayTracker(overlay, route, fallback)
    const held = tracker.current
    // The route `close` was called on, until the route moves on from it.
    const [closed, setClosed] = useState<readonly string[] | null>(null)
    const step = held.step(route)
    const closing = closed !== null && same(closed, route)
    if (closed !== null && !closing) setClosed(null)
    return {
        route: step.route,
        open: step.open && !closing,
        close: () => {
            setClosed(route)
            held.close(back, replace)
        },
    }
}
