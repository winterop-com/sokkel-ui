import type { WindowFullscreenCall, EnterFullscreenOptions } from './fullscreen'

/** The marker the stylesheet covers the window by, set on an element held full screen without the browser's. */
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
 * Hands the library a desktop shell's own full screen, called in place of the browser's from then
 * on; undefined takes it back. Answers with the way to take this one back. `Shell`, `AppBar` and
 * `SignIn` do this with `desktop.setFullscreen`.
 */
export function setDesktopFullscreen(next: WindowFullscreenCall | undefined): () => void {
    call = next
    return () => {
        if (call === next) call = undefined
    }
}

/**
 * Tells the library whether the desktop window is in its own full screen, however it got there: a
 * window leaving it lets go of the element covering it, as the browser's full screen does when it is
 * left. `Shell`, `AppBar` and `SignIn` report `desktop.fullscreen` as it changes.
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
 * Puts `element` in full screen: the desktop window's own, the element covering the window, when
 * the app handed the library the desktop's call, and the browser's otherwise. The page's root
 * element (`document.documentElement`) puts the whole page in full screen and is never covered.
 * Call it from the press that asks, as the browser wants. Answers false only where nothing could
 * be done and `cover` is false.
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
 * Leaves full screen, the desktop's or the browser's. Given `element`, only when that element is the
 * one in full screen, as a part leaving does when it closes or unmounts.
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

/** The element in full screen now, the desktop's or the browser's, or null. */
export function fullscreenElement(): Element | null {
    if (held !== null) return held
    return typeof document === 'undefined' ? null : (document.fullscreenElement ?? null)
}

/** Whether the page is in full screen: the browser's, or the desktop window's own. */
export function isFullscreen(): boolean {
    return windowFull || (typeof document !== 'undefined' && (document.fullscreenElement ?? null) !== null)
}

/** Calls `listener` whenever full screen is entered or left, the desktop's or the browser's; answers with the way to stop. */
export function subscribeFullscreen(listener: () => void): () => void {
    listeners.add(listener)
    if (typeof document !== 'undefined') document.addEventListener('fullscreenchange', listener)
    return () => {
        listeners.delete(listener)
        if (typeof document !== 'undefined') document.removeEventListener('fullscreenchange', listener)
    }
}
