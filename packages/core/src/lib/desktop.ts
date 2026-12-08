'use client'

import { useSyncExternalStore } from 'react'

import { isFullscreen, subscribeFullscreen } from './fullscreen.shared'
import { hasTrafficLights } from './desktop.shared'

export {
    WINDOW_CONTROLS,
    desktopShell,
    desktopShellOf,
    hasTrafficLights,
    isDesktopShell,
    trafficLightsStyle,
    windowPress,
    windowPressHandler,
} from './desktop.shared'

/**
 * How a frame stands in a desktop window whose native title bar is hidden (Electron's
 * `hiddenInset`, Tauri's `Overlay`), so the frame's top strip is the window's only title bar.
 * `Shell`, `AppBar` and `SignIn` take it as `desktop`; the library never imports a desktop shell,
 * so what moves the window is the app's to call.
 *
 * Given at all, the top strip is the window's drag region: it wears `-webkit-app-region: drag`,
 * which Electron's Chromium reads, with every control in it opted out, and it cannot be selected
 * as text.
 */
export interface DesktopWindow {
    /**
     * Room at the strip's start for the window's own buttons, which macOS draws over the page in
     * such a window: `true` for the usual room (`--spacing-traffic-lights`, 80px), or the room in
     * pixels. Leave it off in a browser and off macOS, where nothing is drawn there.
     */
    trafficLights?: boolean | number
    /**
     * The window is in the system's own full screen, where macOS hides its buttons, so no room is
     * left for them. The browser's full screen (`document.fullscreenElement`) is noticed without it,
     * and so is the window's own entered through `setFullscreen`; reported as it changes, the window
     * leaving it by its own way lets go of the part that put it there.
     */
    fullscreen?: boolean
    /**
     * The window's own full screen, called in place of the browser's wherever a part goes full
     * screen (the player's fullscreen view, `VideoPlayer`, a map, a pane expanded with
     * `fullscreen`): `true` to enter, `false` to leave. The part's element then covers the window.
     * Tauri's is `(on) => getCurrentWindow().setFullscreen(on)`; Electron's webview has the
     * browser's own, so an Electron app needs it only to go through its own call. See
     * `lib/fullscreen`.
     */
    setFullscreen?: (on: boolean) => unknown
    /**
     * Called when the strip is pressed outside its controls, for a webview that ignores
     * `app-region` (WKWebView, so Tauri on macOS): the app starts the window's own drag, such as
     * Tauri's `getCurrentWindow().startDragging()`.
     */
    onWindowDrag?: () => void
    /** Called when the strip is double-clicked outside its controls: the app zooms the window, as a title bar does. */
    onWindowZoom?: () => void
}

/** Whether the page is in full screen, the browser's or the desktop window's own, following it as it changes. */
export function useFullscreen(): boolean {
    return useSyncExternalStore(subscribeFullscreen, isFullscreen, () => false)
}

/** `hasTrafficLights`, dropping the room while the window is in full screen, the browser's or the system's. */
export function useTrafficLights(desktop: DesktopWindow | undefined): boolean {
    return hasTrafficLights(desktop, useFullscreen())
}

/** The desktop shell a page runs in, read from the globals each one puts on the window. */
export type DesktopShell = 'electron' | 'tauri'
