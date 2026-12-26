import { clampNumber } from '../lib/numbers'

/** How a drag on a scrub handle changes a number. */
export interface ScrubOptions {
    /** The change of the value for one pixel of the drag, and the grid for the value. */
    step?: number
    min?: number
    max?: number
    /** Fine steps, each a tenth of `step`, as with Shift. */
    fine?: boolean
}

/**
 * The cursor and touch behavior of a scrub handle. A sideways drag changes the value, and the page
 * can still scroll up and down.
 */
export const SCRUB_HANDLE = 'cursor-ew-resize touch-pan-y select-none'

/**
 * The distance, in pixels, that a press must move before it counts as a scrub. Thus a click on the
 * handle stays a click.
 */
export const SCRUB_SLOP = 3

/** How many decimals a number is written with. */
function decimals(value: number): number {
    const written = String(value)
    const point = written.indexOf('.')
    return point < 0 ? 0 : written.length - point - 1
}

/**
 * The position of a scrub after a drag of `pixels`. One pixel is one step, or a tenth of a step
 * with `fine`. The result stays inside the bounds, so a drag back from past a bound changes the
 * value immediately. The result is not on the grid of steps. `scrubbed` puts it there.
 */
export function scrubBy(at: number, pixels: number, { step = 1, min, max, fine = false }: ScrubOptions = {}): number {
    return clampNumber(at + pixels * (fine ? step / 10 : step), min, max)
}

/**
 * The value of a scrub at `at`. It is on the grid of steps from `min` (or 0), or of a tenth of
 * `step` with `fine`. It has no more decimals than the step, and stays inside the bounds. At a
 * bound, the value is the bound, on the grid or not, so a drag to the end reaches it.
 */
export function scrubbed(at: number, { step = 1, min, max, fine = false }: ScrubOptions = {}): number {
    if (max !== undefined && at >= max) return max
    if (min !== undefined && at <= min) return min
    const unit = fine ? step / 10 : step
    const origin = min ?? 0
    const places = Math.max(decimals(step) + (fine ? 1 : 0), decimals(origin))
    return clampNumber(Number((origin + Math.round((at - origin) / unit) * unit).toFixed(places)), min, max)
}
