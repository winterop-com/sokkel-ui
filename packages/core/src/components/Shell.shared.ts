import type { WordsPart } from '../lib/words'
import type { HeadingMarks, ShellPanelWords, ShellWords } from './Shell'

export { overSearch } from '../lib/shortcuts'

/** The `h1`s in a page's area now, each with its words. */
export const headingMarks = (area: ParentNode | null): HeadingMarks =>
    [...(area?.querySelectorAll('h1') ?? [])].map((h) => [h, h.textContent])

/** Whether the reader last pressed the pointer rather than a key. */
let pointerLast = false

let watching = false

/**
 * Starts noting whether the reader last pressed the pointer or a key, once for the page, so a heading
 * a route focuses shows its ring only after a key.
 */
export function watchInput(): void {
    if (watching || typeof addEventListener !== 'function') return
    watching = true
    addEventListener('pointerdown', () => (pointerLast = true), { capture: true, passive: true })
    addEventListener('keydown', () => (pointerLast = false), { capture: true, passive: true })
}

/**
 * Moves the focus to the first `h1` in a page's area a reader can see (laid out, outside any inert
 * or `aria-hidden` part) that is none of `before`, the headings shown before the route changed,
 * unless its words changed. It is focusable only until the focus leaves it unless it was already,
 * and shows no ring when the reader last pressed the pointer (`watchInput`); false when the area
 * has none.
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

/** The element that has the focus, or null where there is no document. */
export const focusedNow = (): Element | null => (typeof document === 'undefined' ? null : document.activeElement)

/**
 * Focuses a new page's heading (`focusHeading`) once it shows, looking again every 50 ms while the
 * page loads, for `wait` ms at most and until the reader presses a key or the pointer. A part of the
 * page that moves the focus into it itself, such as `Markdown` opened at a `line`, keeps it: the
 * looking stops once the focus is inside the area on anything but `focused`, what had it as the
 * route changed. Returns the way to stop looking.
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

/** The shell's own words in English; a shell with words of its own starts from these. */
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

/** The words of a screen's side panel in English: its toggle's, in place of the shell's while it is shown. */
export const SHELL_PANEL_WORDS: ShellPanelWords = {
    show: 'Show the details',
    hide: 'Hide the details',
}

/** Where a catalog holds a screen's side panel's words. */
export const SHELL_PANEL_PART: WordsPart<ShellPanelWords> = { id: 'shellPanel', words: SHELL_PANEL_WORDS }
