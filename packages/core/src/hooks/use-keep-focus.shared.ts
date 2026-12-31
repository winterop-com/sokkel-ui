/** What Tab stops at. */
const STOPS = 'a[href], button, input, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]'

/** The largest areas in which another control is a fair place for the focus: a dialog, and not the page itself. */
const EDGE = 'dialog, [role="dialog"], [role="alertdialog"]'
const PAGE = 'main, body, html'

/** Whether an element cannot have the focus anymore: it is out of the page, disabled or hidden. */
export function isGone(element: HTMLElement): boolean {
    return !element.isConnected || element.matches(':disabled') || element.closest('[inert], [hidden]') !== null
}

/** Whether an element has a place on the page. Without one, a style hides it or an area around it. */
export const isDrawn = (element: HTMLElement): boolean => element.getClientRects().length > 0

/** Whether a person types text in an element. */
export function isText(element: HTMLElement): boolean {
    if (element instanceof HTMLInputElement)
        return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'file', 'color'].includes(element.type)
    return element.matches('textarea, [contenteditable]:not([contenteditable="false"])')
}

/** Whether Tab stops at an element now. */
function isStop(element: HTMLElement): boolean {
    return (
        element.tabIndex >= 0 &&
        !isGone(element) &&
        element.closest('[aria-hidden="true"]') === null &&
        isDrawn(element) &&
        getComputedStyle(element).visibility !== 'hidden'
    )
}

/** A place on the screen, as `getBoundingClientRect` gives it. */
export type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>

/** How far the middles of two boxes are from each other, squared. */
function apart(a: Box, b: Box): number {
    const x = (a.left + a.right - b.left - b.right) / 2
    const y = (a.top + a.bottom - b.top - b.bottom) / 2
    return x * x + y * y
}

/**
 * The control that gets the focus after one that went away: the nearest one on the screen, in the
 * smallest area around the lost control that is still there and has a control. `around` is the areas
 * that held it, the smallest first, and `box` is where it was. The search does not go past a dialog,
 * and never takes the full page. Then the result is undefined.
 */
export function nearestStop(around: readonly HTMLElement[], box: Box): HTMLElement | undefined {
    for (const area of around) {
        if (!area.isConnected) continue
        if (area.matches(PAGE)) return undefined
        const stops = [...area.querySelectorAll<HTMLElement>(STOPS)].filter(isStop)
        if (stops.length > 0) {
            const far = new Map(stops.map((stop) => [stop, apart(stop.getBoundingClientRect(), box)]))
            return stops.reduce((best, stop) => ((far.get(stop) ?? 0) < (far.get(best) ?? 0) ? stop : best))
        }
        if (area.matches(EDGE)) return undefined
    }
    return undefined
}

/** The control that has the focus, with the areas around it and its place at the last key. A text field has no place. */
export interface Held {
    element: HTMLElement
    around: HTMLElement[]
    box: Box | undefined
    /** What had the focus in the layer below: the control that opened this menu or dialog. */
    below: Held | undefined
}

/** The layer that a control is in: the page, or one menu or dialog over it. */
const layer = (one: Held) => one.around.findLast((area) => area.parentElement === document.body)

/** What had the focus below `next`: the last control of the layer under its own. */
export function under(next: Held, last: Held | undefined): Held | undefined {
    for (let one = last; one !== undefined; one = one.below) if (layer(one) === layer(next)) return one.below
    return last
}

/** The control that gets the focus after `lost`. After a menu or a dialog it is the opener, or the one nearest to it. */
export function after(lost: Held): HTMLElement | undefined {
    if (lost.box === undefined) return undefined
    const near = nearestStop(lost.around, lost.box)
    if (near !== undefined || lost.below === undefined) return near
    return isGone(lost.below.element) ? after(lost.below) : lost.below.element
}

/** What the hook knows: the control that has the focus, and the timer that waits before the focus moves. */
export const kept: { held?: Held; timer?: ReturnType<typeof setTimeout> } = {}

/** Forgets the control that had the focus, for a move that puts the focus somewhere itself, as a new page does. */
export function forgetFocus(): void {
    kept.held = undefined
    clearTimeout(kept.timer)
    kept.timer = undefined
}
