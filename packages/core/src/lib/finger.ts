import { isValidElement } from 'react'

/**
 * A hit area a finger square, centered on a small trigger below `md`, drawn as an invisible
 * `::after` so the trigger keeps its size and the row around it its height.
 */
export const FINGER_HIT =
    'relative max-md:after:absolute max-md:after:top-1/2 max-md:after:left-1/2 max-md:after:size-finger max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2'

/** The finger square of `FINGER_HIT` for a trigger placed by its own position (`absolute`), which already holds its `::after`. */
export const FINGER_AREA =
    'max-md:after:absolute max-md:after:top-1/2 max-md:after:left-1/2 max-md:after:size-finger max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2'

/**
 * A hit area a finger tall across the trigger's own width below `md`, for a trigger whose neighbours
 * stand beside it closer than a finger: their areas meet at their edges rather than overlap.
 */
export const FINGER_TALL =
    'relative max-md:after:absolute max-md:after:inset-x-0 max-md:after:top-1/2 max-md:after:h-finger max-md:after:-translate-y-1/2'

// The hit area makes its trigger `relative` and draws on its `::after`: an element placed by its own
// position, or drawing its own `::after`, keeps both.
const OWN_PLACE = /(^|\s|:)(absolute|fixed|sticky|static)(\s|$)|(^|\s)([\w-]+:)*after:/
const OWN_AFTER = /(^|\s)([\w-]+:)*after:/

/**
 * Whether a trigger takes the finger hit area: one the library draws itself, or one given a
 * `render` element whose own classes neither place it nor draw its `::after`. A trigger whose
 * classes are a function, or whose `render` is a function, is left as it is, and so is one whose
 * classes draw its `::after` (a hit area of its own, such as `FINGER_TALL`).
 */
export function takesFinger(render: unknown, className: unknown): boolean {
    if (className !== undefined && typeof className !== 'string') return false
    if (className !== undefined && OWN_AFTER.test(className)) return false
    if (render === undefined) return true
    if (!isValidElement<{ className?: unknown }>(render)) return false
    const own = render.props.className
    if (own === undefined) return true
    return typeof own === 'string' && !OWN_PLACE.test(own)
}
