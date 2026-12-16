import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { ImageLightboxWords, Size, Point } from './ImageLightbox'

export const IMAGE_LIGHTBOX_WORDS: ImageLightboxWords = {
    open: 'Open the image full screen',
    close: 'Close',
    previous: 'Previous image',
    next: 'Next image',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit to screen',
    actual: 'Actual size',
    count: (index, total) => `${writeCount(index)} of ${writeCount(total)}`,
}

/** Where a catalog holds an image lightbox's words, and the arguments its phrases name. */
export const IMAGE_LIGHTBOX_PART: WordsPart<ImageLightboxWords> = {
    id: 'imageLightbox',
    words: IMAGE_LIGHTBOX_WORDS,
    args: { count: 'index total' },
}

/** An image lightbox's phrases as ICU messages in English, for the catalog. */
export const IMAGE_LIGHTBOX_MESSAGES: WordMessages<ImageLightboxWords> = {
    count: '{index} of {total}',
}

/** The checkered ground a picture with transparent parts sits on, in the muted ink, 16px squares. */
export const CHECKERED_GROUND = 'bg-[repeating-conic-gradient(var(--muted)_0_25%,transparent_0_50%)] bg-[length:16px_16px]'

/** How far the zoom goes past the fit: this many times, or twice the image's own pixels when that is more. */
const ZOOM_REACH = 4

/** The share of its own size an image is drawn at to fit `room`, never larger than its own pixels. */
export function fitScale(image: Size, room: Size): number {
    if (image.width <= 0 || image.height <= 0) return 1
    return Math.max(0, Math.min(1, room.width / image.width, room.height / image.height))
}

/** The most the zoom goes to, as a multiple of the fit: `ZOOM_REACH`, or twice the image's own pixels when that is more. */
export function maxZoom(fit: number): number {
    return fit > 0 ? Math.max(ZOOM_REACH, 2 / fit) : ZOOM_REACH
}

/** A zoom held between the fit (1) and `max`. */
export function clampZoom(zoom: number, max: number): number {
    if (!Number.isFinite(zoom)) return 1
    return Math.min(Math.max(1, max), Math.max(1, zoom))
}

/**
 * A pan held so the zoomed image never leaves a gap at an edge it overflows: centered on an axis
 * where it is smaller than the stage, and no further than its overflow on one where it is larger.
 * `drawn` is the image's size at the fit, `zoom` how far it is zoomed past that.
 */
export function clampPan(pan: Point, drawn: Size, zoom: number, stage: Size): Point {
    const spareX = Math.max(0, (drawn.width * zoom - stage.width) / 2)
    const spareY = Math.max(0, (drawn.height * zoom - stage.height) / 2)
    // Adding zero turns a negative zero into zero.
    return {
        x: Math.min(spareX, Math.max(-spareX, pan.x)) + 0,
        y: Math.min(spareY, Math.max(-spareY, pan.y)) + 0,
    }
}

/** The pan that keeps the point under `at`, measured from the stage's middle, in place as the zoom goes from `from` to `to`. */
export function zoomAt(pan: Point, at: Point, from: number, to: number): Point {
    const ratio = to / from
    return { x: at.x - (at.x - pan.x) * ratio, y: at.y - (at.y - pan.y) * ratio }
}

/** The zoom a double press goes to from the fit: the image's own pixels, or twice the fit for an image already shown at its own size. */
export function actualZoom(fit: number): number {
    return fit > 0 && 1 / fit > 1.01 ? 1 / fit : 2
}

/** Whether a point, measured from the stage's middle, lies on the image as the view draws it. */
export function onImage(at: Point, drawn: Size | undefined, view: { zoom: number; pan: Point }): boolean {
    if (drawn === undefined) return true
    return Math.abs(at.x - view.pan.x) <= (drawn.width * view.zoom) / 2 && Math.abs(at.y - view.pan.y) <= (drawn.height * view.zoom) / 2
}
