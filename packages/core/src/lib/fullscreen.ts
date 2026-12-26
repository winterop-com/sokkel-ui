'use client'

import { useLayoutEffect, useRef } from 'react'

import type { DesktopWindow } from './desktop'
import { reportDesktopFullscreen, setDesktopFullscreen } from './fullscreen.shared'

export {
    FULLSCREEN_ATTRIBUTE,
    enterFullscreen,
    exitFullscreen,
    fullscreenElement,
    isFullscreen,
    reportDesktopFullscreen,
    setDesktopFullscreen,
    subscribeFullscreen,
} from './fullscreen.shared'

/**
 * Full screen for every part that uses it: the player's fullscreen view, `VideoPlayer`, a map, or a
 * pane expanded with `fullscreen`. A part starts it with `enterFullscreen` and leaves it with
 * `exitFullscreen`. It follows the state through `subscribeFullscreen` and `fullscreenElement`. It
 * never uses the browser's own calls, so that a desktop shell can replace them.
 *
 * In a browser, this is the browser's full screen: `requestFullscreen`, `document.exitFullscreen`
 * and `fullscreenchange`.
 *
 * In some desktop shells, the webview has no full screen for an element (Tauri on macOS). The app
 * then gives the library the call of its window one time. This is `setFullscreen` on the `desktop`
 * of `Shell` (or `AppBar`, `SignIn`, or `useDesktopFullscreen` in an app without them).
 *
 * A part that goes full screen then puts the window in its own full screen through that call. The
 * element of the part covers the window. It is in the top layer where the webview has one, as in the
 * browser's full screen. Escape leaves, as in a browser. The window can also leave its full screen
 * through the button or menu of the system. The element then goes back to its place after the app
 * reports it through `desktop.fullscreen`.
 *
 * Some browsers have no full screen for an element (an iPhone). There, the element covers the window
 * in the same way, unless the part turns that off.
 */

/** The call of a desktop shell that puts its window in its own full screen (`true`) or takes it out (`false`). */
export type WindowFullscreenCall = (on: boolean) => unknown

export interface EnterFullscreenOptions {
    /**
     * Whether the element covers the window when neither the desktop nor the browser can put it in
     * full screen, or when the browser refuses. The default is true. A part with another method
     * turns it off, such as a video on an iPhone.
     */
    cover?: boolean
}

/**
 * Gives the full screen of the desktop window to every part that goes full screen, while the
 * component is mounted. `desktop.setFullscreen` replaces the browser's call, and
 * `desktop.fullscreen` tells when the window left full screen through the system. `Shell`, `AppBar`
 * and `SignIn` call this hook with their `desktop`. An app without them calls it one time at its
 * root.
 */
export function useDesktopFullscreen(desktop: DesktopWindow | undefined): void {
    const latest = useRef(desktop?.setFullscreen)
    useLayoutEffect(() => {
        latest.current = desktop?.setFullscreen
    })
    const given = desktop?.setFullscreen !== undefined
    useLayoutEffect(() => {
        if (!given) return
        return setDesktopFullscreen((on) => latest.current?.(on))
    }, [given])
    const reported = desktop?.fullscreen
    useLayoutEffect(() => {
        if (reported !== undefined) reportDesktopFullscreen(reported)
    }, [reported])
}
