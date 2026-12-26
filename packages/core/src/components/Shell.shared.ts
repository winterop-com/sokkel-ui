import type { WordsPart } from '../lib/words'
import type { HeadingMarks, ShellPanelWords, ShellWords } from './Shell'

export { overSearch } from '../lib/shortcuts'

/** The current `h1`s in the area of a page, each with its words. */
export const headingMarks = (area: ParentNode | null): HeadingMarks =>
    [...(area?.querySelectorAll('h1') ?? [])].map((h) => [h, h.textContent])

/** Whether the reader last pressed the pointer rather than a key. */
let pointerLast = false

let watching = false

/**
 * Starts to record whether the reader last used the pointer or a key, one time for the page. A
 * heading that gets the focus on a route change then shows its ring only after a key.
 */
export function watchInput(): void {
    if (watching || typeof addEventListener !== 'function') return
    watching = true
    addEventListener('pointerdown', () => (pointerLast = true), { capture: true, passive: true })
    addEventListener('keydown', () => (pointerLast = false), { capture: true, passive: true })
}

/**
 * Moves the focus to the first `h1` that a reader can see in the area of a page. The heading must
 * have a layout and be outside any inert or `aria-hidden` part. It must not be one of `before`, the
 * headings from before the route change, unless its words changed.
 *
 * The heading can have the focus only until the focus leaves it, unless it could have it before. It
 * shows no ring when the reader last used the pointer (`watchInput`). The result is false when the
 * area has no such heading.
 */
export function focusHeading(area: ParentNode | null, before: HeadingMarks = []): boolean {
    const heading = headingMarks(area).find(
        ([h, words]) =>
            h.getClientRects().length > 0 && !h.closest('[inert],[aria-hidden=true]') && !before.some(([b, w]) => b === h && w === words),
    )?.[0]
    if (!heading) return false
    if (!heading.hasAttribute('tabindex')) {
        heading.tabIndex = -1
        heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true })
    }
    // Moved there by the pointer, the heading shows no ring until the focus leaves it.
    if (pointerLast) {
        heading.setAttribute('data-focus-quiet', '')
        heading.addEventListener('blur', () => heading.removeAttribute('data-focus-quiet'), { once: true })
    }
    // The page keeps its scroll: a page restored by useScrollMemory is not pulled back to its heading.
    heading.focus({ preventScroll: true })
    return true
}

/** The element with the focus, or null where there is no document. */
export const focusedNow = (): Element | null => (typeof document === 'undefined' ? null : document.activeElement)

/**
 * Moves the focus to the heading of a new page (`focusHeading`) when it shows. While the page loads,
 * it looks again every 50 ms, for a maximum of `wait` ms. It stops when the reader presses a key or
 * the pointer.
 *
 * A part of the page can move the focus into the page itself, as `Markdown` does when it opens at a
 * `line`. That part keeps the focus. The search stops when an element inside the area has the focus,
 * unless that element is `focused`, which had it at the route change. Returns a function that stops
 * the search.
 */
export function awaitHeading(area: HTMLElement, before?: HeadingMarks, wait = 3000, focused: Element | null = focusedNow()): () => void {
    const done = new AbortController()
    const stop = () => done.abort()
    const placed = () => {
        const now = focusedNow()
        return now !== null && now !== focused && now !== area && area.contains(now)
    }
    const look = () => (placed() || focusHeading(area, before) || (wait -= 50) < 0) && stop()
    const timer = setInterval(look, 50)
    done.signal.onabort = () => clearInterval(timer)
    for (const type of ['keydown', 'pointerdown']) addEventListener(type, stop, { capture: true, signal: done.signal })
    look()
    return stop
}

/** The English words of the shell. A shell with its own words starts from these. */
export const SHELL_WORDS: ShellWords = {
    menu: 'Open the navigation',
    close: 'Close the navigation',
    showPanel: 'Show the panel',
    hidePanel: 'Hide the panel',
    panelTabs: 'Panel',
    openPalette: 'Open the command palette',
    openShortcuts: 'Show the keyboard shortcuts',
    places: 'Places',
}

/** Where a catalog holds a shell's words. */
export const SHELL_PART: WordsPart<ShellWords> = { id: 'shell', words: SHELL_WORDS }

/** The English words of a screen's side panel. They are for its toggle, in place of the shell's words while the panel shows. */
export const SHELL_PANEL_WORDS: ShellPanelWords = {
    show: 'Show the details',
    hide: 'Hide the details',
}

/** Where a catalog holds a screen's side panel's words. */
export const SHELL_PANEL_PART: WordsPart<ShellPanelWords> = { id: 'shellPanel', words: SHELL_PANEL_WORDS }
