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
 * How a frame fits in a desktop window without its native title bar (`hiddenInset` of Electron,
 * `Overlay` of Tauri). The top strip of the frame is then the only title bar of the window. `Shell`,
 * `AppBar` and `SignIn` take it as `desktop`. The library never imports a desktop shell, so the app
 * itself makes the calls that move the window.
 *
 * When the app gives this object, the top strip is the drag region of the window. It has
 * `-webkit-app-region: drag`, which the Chromium of Electron reads, and all its controls are
 * excluded. A user cannot select the strip as text.
 */
export interface DesktopWindow {
    /**
     * The space at the start of the strip for the window's own buttons, which macOS draws over the
     * page in such a window. `true` gives the usual space (`--spacing-traffic-lights`, 80px), and a
     * number gives it in pixels. Do not set it in a browser or on systems other than macOS, because
     * there are no buttons there.
     */
    trafficLights?: boolean | number
    /**
     * Whether the window is in the system's own full screen. macOS hides the buttons there, so the
     * strip leaves no space for them. The library detects the browser's full screen
     * (`document.fullscreenElement`) without this, and also a window that entered full screen
     * through `setFullscreen`.
     *
     * Report each change. If the window leaves full screen through the system, the part that started
     * the full screen then ends it too.
     */
    fullscreen?: boolean
    /**
     * Puts the window in its own full screen (`true`) or takes it out (`false`). The library calls
     * it in place of the browser's function for every part that goes full screen: the player's
     * fullscreen view, `VideoPlayer`, a map, or a pane expanded with `fullscreen`. The element of
     * the part then covers the window.
     *
     * For Tauri it is `(on) => getCurrentWindow().setFullscreen(on)`. The webview of Electron has
     * the browser's own full screen, so an Electron app needs this only to use its own call. See
     * `lib/fullscreen`.
     */
    setFullscreen?: (on: boolean) => unknown
    /**
     * Called on a press on the strip outside its controls, for a webview that ignores `app-region`
     * (WKWebView, thus Tauri on macOS). The app then starts the window's own drag, such as
     * `getCurrentWindow().startDragging()` of Tauri.
     */
    onWindowDrag?: () => void
    /**
     * Called on a double click on the strip outside its controls. The app then zooms the window, as
     * a title bar does.
     */
    onWindowZoom?: () => void
}

/**
 * Whether the page is in full screen, that of the browser or that of the desktop window. The value
 * follows the changes.
 */
export function useFullscreen(): boolean {
    return useSyncExternalStore(subscribeFullscreen, isFullscreen, () => false)
}

/**
 * The same as `hasTrafficLights`, but without the space while the window is in full screen, that of
 * the browser or that of the system.
 */
export function useTrafficLights(desktop: DesktopWindow | undefined): boolean {
    return hasTrafficLights(desktop, useFullscreen())
}

/** The desktop shell in which a page runs, from the globals that each one puts on the window. */
export type DesktopShell = 'electron' | 'tauri'
