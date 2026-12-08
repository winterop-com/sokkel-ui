import { clampNumber } from '../lib/numbers'

/** How a drag on a scrub handle moves a number. */
export interface ScrubOptions {
    /** How far one pixel of the drag moves the value, and the grid the value falls on. */
    step?: number
    min?: number
    max?: number
    /** Fine steps, a tenth of `step` each, as Shift gives. */
    fine?: boolean
}

/** The cursor and touch behavior of a scrub handle: a drag across it, the page still scrolling up and down. */
export const SCRUB_HANDLE = 'cursor-ew-resize touch-pan-y select-none'

/** How far, in pixels, a press must travel before it counts as a scrub, so a click on the handle stays a click. */
export const SCRUB_SLOP = 3

/** How many decimals a number is written with. */
function decimals(value: number): number {
    const written = String(value)
    const point = written.indexOf('.')
    return point < 0 ? 0 : written.length - point - 1
}

/**
 * Where a scrub stands after a drag of `pixels`: one step a pixel, a tenth of a step with `fine`,
 * kept within the bounds, so a drag back from past a bound moves the value at once. The result is
 * not on the step grid yet; `scrubbed` puts it there.
 */
export function scrubBy(at: number, pixels: number, { step = 1, min, max, fine = false }: ScrubOptions = {}): number {
    return clampNumber(at + pixels * (fine ? step / 10 : step), min, max)
}

/**
 * The value a scrub at `at` gives: on the grid of steps from `min` (or 0), of a tenth of `step`
 * with `fine`, written with no more decimals than the step has, and kept within the bounds; at a
 * bound it is the bound, on the grid or not, so a drag to the end reaches it.
 */
export function scrubbed(at: number, { step = 1, min, max, fine = false }: ScrubOptions = {}): number {
    if (max !== undefined && at >= max) return max
    if (min !== undefined && at <= min) return min
    const unit = fine ? step / 10 : step
    const origin = min ?? 0
    const places = Math.max(decimals(step) + (fine ? 1 : 0), decimals(origin))
    return clampNumber(Number((origin + Math.round((at - origin) / unit) * unit).toFixed(places)), min, max)
}
