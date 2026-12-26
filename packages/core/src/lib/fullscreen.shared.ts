import type { WindowFullscreenCall, EnterFullscreenOptions } from './fullscreen'

/**
 * The attribute with which the stylesheet covers the window. It is on an element that is in full
 * screen without the browser's function.
 */
export const FULLSCREEN_ATTRIBUTE = 'data-fullscreen'

let call: WindowFullscreenCall | undefined

/** Whether the desktop window is in its own full screen, as far as the library knows. */
let windowFull = false

/** Whether the library's own call put the window there, so leaving takes it out again. */
let ours = false

/** The element covering the window, or null. */
let held: Element | null = null

const listeners = new Set<() => void>()

function tell(): void {
    for (const listener of listeners) listener()
}

/** Runs the desktop's call, never letting it throw or reject into the part that asked. */
function run(on: boolean): void {
    try {
        const answer = call?.(on)
        if (answer instanceof Promise) answer.catch(() => undefined)
    } catch {
        // The window stays as it was; the element still covers it.
    }
}

function onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !event.defaultPrevented) exitFullscreen()
}

function isRoot(element: Element): boolean {
    return typeof document !== 'undefined' && element === document.documentElement
}

type Layered = Element & { showPopover?: () => void; hidePopover?: () => void }

/** Holds `element` over the window: marked for the stylesheet, in the top layer where there is one. */
function take(element: Element): void {
    if (held === element) return
    if (held !== null) release()
    held = element
    if (isRoot(element)) return
    element.setAttribute(FULLSCREEN_ATTRIBUTE, 'window')
    const layered = element as Layered
    if (typeof layered.showPopover === 'function') {
        try {
            element.setAttribute('popover', 'manual')
            layered.showPopover()
        } catch {
            element.removeAttribute('popover')
        }
    }
    document.addEventListener('keydown', onKey)
}

/** Lets the held element go back where it stands. */
function release(): void {
    const element = held
    held = null
    if (element === null || isRoot(element)) return
    document.removeEventListener('keydown', onKey)
    element.removeAttribute(FULLSCREEN_ATTRIBUTE)
    if (element.hasAttribute('popover')) {
        try {
            ;(element as Layered).hidePopover?.()
        } catch {
            // Already hidden.
        }
        element.removeAttribute('popover')
    }
}

/**
 * Gives the library the full screen call of a desktop shell. The library then uses it in place of
 * the browser's call. Undefined removes it. Returns the function that removes this one. `Shell`,
 * `AppBar` and `SignIn` do this with `desktop.setFullscreen`.
 */
export function setDesktopFullscreen(next: WindowFullscreenCall | undefined): () => void {
    call = next
    return () => {
        if (call === next) call = undefined
    }
}

/**
 * Tells the library whether the desktop window is in its own full screen, for any cause. When the
 * window leaves full screen, the element that covers it goes back to its place, as in the browser's
 * full screen. `Shell`, `AppBar` and `SignIn` report each change of `desktop.fullscreen`.
 */
export function reportDesktopFullscreen(on: boolean): void {
    if (on === windowFull) return
    windowFull = on
    if (!on) {
        ours = false
        if (held !== null && call !== undefined) release()
    }
    tell()
}

/**
 * Puts `element` in full screen. If the app gave the library the call of the desktop, the desktop
 * window goes in its own full screen. The element then covers the window. If not, the browser's full
 * screen is used. The root element of the page (`document.documentElement`) puts the full page in
 * full screen, and never covers the window.
 *
 * Call it from the press of the user, because the browser needs that. It returns false only when
 * nothing is possible and `cover` is false.
 */
export function enterFullscreen(element: Element, { cover = true }: EnterFullscreenOptions = {}): boolean {
    if (call !== undefined) {
        take(element)
        if (!windowFull) {
            windowFull = true
            ours = true
            run(true)
        }
        tell()
        return true
    }
    const covered = () => {
        if (!cover || isRoot(element)) return
        take(element)
        tell()
    }
    if (typeof element.requestFullscreen === 'function') {
        try {
            Promise.resolve(element.requestFullscreen()).catch(covered)
        } catch {
            covered()
        }
        return true
    }
    if (!cover || isRoot(element)) return false
    covered()
    return true
}

/**
 * Leaves full screen, that of the desktop or that of the browser. With `element`, it leaves only
 * when that element is in full screen. Use this when a part closes or unmounts.
 */
export function exitFullscreen(element?: Element): void {
    if (held !== null && (element === undefined || element === held)) {
        release()
        if (ours) {
            ours = false
            windowFull = false
            run(false)
        }
        tell()
        return
    }
    if (typeof document === 'undefined') return
    const current = document.fullscreenElement
    if (current === null || current === undefined || (element !== undefined && element !== current)) return
    try {
        Promise.resolve(document.exitFullscreen()).catch(() => undefined)
    } catch {
        // Already left.
    }
}

/** The element that is in full screen now, that of the desktop or that of the browser, or null. */
export function fullscreenElement(): Element | null {
    if (held !== null) return held
    return typeof document === 'undefined' ? null : (document.fullscreenElement ?? null)
}

/** Whether the page is in full screen: that of the browser, or that of the desktop window. */
export function isFullscreen(): boolean {
    return windowFull || (typeof document !== 'undefined' && (document.fullscreenElement ?? null) !== null)
}

/**
 * Calls `listener` each time full screen starts or ends, that of the desktop or that of the browser.
 * Returns the function that stops it.
 */
export function subscribeFullscreen(listener: () => void): () => void {
    listeners.add(listener)
    if (typeof document !== 'undefined') document.addEventListener('fullscreenchange', listener)
    return () => {
        listeners.delete(listener)
        if (typeof document !== 'undefined') document.removeEventListener('fullscreenchange', listener)
    }
}
