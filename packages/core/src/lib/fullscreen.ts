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
 * Full screen for every part that goes full screen: the player's fullscreen view, `VideoPlayer`, a
 * map, a pane expanded with `fullscreen`. A part asks for it with `enterFullscreen` and leaves with
 * `exitFullscreen`, and follows it through `subscribeFullscreen` and `fullscreenElement`, never
 * through the browser's own calls, so a desktop shell can stand in for them.
 *
 * In a browser this is the browser's full screen: `requestFullscreen`, `document.exitFullscreen`
 * and `fullscreenchange`.
 *
 * In a desktop shell whose webview has no full screen of its own for an element (Tauri on macOS),
 * the app hands the library its window's call once, as `setFullscreen` on the `desktop` it gives
 * `Shell` (or `AppBar`, `SignIn`, or `useDesktopFullscreen` where it draws none of them). Then a
 * part going full screen puts the window in its own full screen through that call, and the part's
 * element covers the window, standing in the top layer where the webview has one, as the
 * browser's full screen puts it there; Escape leaves, as it does in a browser. The window leaving
 * its full screen by its own way (the system's button or menu) lets the element go, once the app
 * reports it through `desktop.fullscreen`.
 *
 * Where a browser has no full screen for an element (an iPhone), the element covers the window
 * the same way, unless the part asks not to.
 */

/** A desktop shell's call that puts its window in its own full screen (`true`) or takes it out (`false`). */
export type WindowFullscreenCall = (on: boolean) => unknown

export interface EnterFullscreenOptions {
    /**
     * Whether the element covers the window where neither the desktop nor the browser can put it in
     * full screen, or the browser refuses; true unless the part has a way of its own, as a video on
     * an iPhone has.
     */
    cover?: boolean
}

/**
 * Hands every part that goes full screen the desktop window's own full screen while mounted:
 * `desktop.setFullscreen` stands in for the browser's, and `desktop.fullscreen` says when the window
 * left it by its own way. `Shell`, `AppBar` and `SignIn` call it with their `desktop`; an app that
 * draws none of them calls it once at its root.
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
