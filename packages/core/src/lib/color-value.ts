/**
 * A color as hue (0 to 360), saturation and value (each 0 to 1), and its alpha (0 to 1) when it has
 * one. The area and the strip of a color picker move through this space.
 */
export interface Hsv {
    h: number
    s: number
    v: number
    /** The opacity of the color, from 0 (clear) to 1. A color without it is opaque, and its text has no alpha. */
    a?: number
}

/** How to read a color. With `alpha`, the result includes the alpha, as `#rrggbbaa`. */
export interface ColorReading {
    alpha?: boolean
}

/**
 * Reads the color in `text` as `#rrggbb` in lower case, or null when it is not a color. It reads
 * `#rgb`, `#rrggbb` (the `#` is optional) and `rgb(r, g, b)`.
 *
 * With `alpha`, the result is `#rrggbbaa`. It then also reads `#rgba`, `#rrggbbaa`,
 * `rgba(r, g, b, a)` and `rgb(r g b / a)`, with the alpha as a fraction or a percent. A color
 * without an alpha is opaque.
 */
export function readColor(text: string, { alpha = false }: ColorReading = {}): string | null {
    const typed = text.trim().toLowerCase()
    const hex = (alpha ? /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/ : /^#?([0-9a-f]{3}|[0-9a-f]{6})$/).exec(typed)?.[1]
    if (hex !== undefined) {
        const long = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex
        return `#${long}${alpha && long.length === 6 ? 'ff' : ''}`
    }
    const call = /^(rgba?)\((.*)\)$/.exec(typed)
    if (call === null || (call[1] === 'rgba' && !alpha)) return null
    const inner = call[2].trim()
    let parts: string[]
    let opacity: string | undefined
    if (inner.includes(',')) {
        parts = inner.split(',').map((part) => part.trim())
        if (alpha && parts.length === 4) opacity = parts.pop()
    } else {
        const [channels, after, ...more] = inner.split('/')
        if (more.length > 0 || (after !== undefined && !alpha)) return null
        parts = channels.trim().split(/\s+/)
        opacity = after?.trim()
    }
    if (parts.length !== 3 || !parts.every((part) => /^\d{1,3}$/.test(part))) return null
    const channels = parts.map(Number)
    if (!channels.every((channel) => channel <= 255)) return null
    const color = hexOf(channels[0], channels[1], channels[2])
    if (!alpha) return color
    const a = opacity === undefined ? 1 : readOpacity(opacity)
    return a === null ? null : color + byte(a)
}

/** An alpha written as a fraction (`0.4`) or a percent (`40%`), or null when it is neither or out of 0 to 1. */
function readOpacity(text: string): number | null {
    const percent = /^(\d{1,3}(?:\.\d+)?)%$/.exec(text)
    const value = percent === null ? (/^(?:0|1|0?\.\d+|1\.0*)$/.test(text) ? Number(text) : Number.NaN) : Number(percent[1]) / 100
    return value >= 0 && value <= 1 ? value : null
}

/** Changes a `#rrggbb` color into hue, saturation and value. A `#rrggbbaa` color also gives its alpha. */
export function toHsv(hex: string): Hsv {
    const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    const max = Math.max(r, g, b)
    const range = max - Math.min(r, g, b)
    let h = 0
    if (range > 0) {
        if (max === r) h = ((g - b) / range) % 6
        else if (max === g) h = (b - r) / range + 2
        else h = (r - g) / range + 4
    }
    const hsv: Hsv = { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : range / max, v: max }
    return hex.length === 9 ? { ...hsv, a: Number.parseInt(hex.slice(7, 9), 16) / 255 } : hsv
}

/** Changes hue, saturation and value into `#rrggbb`, or into `#rrggbbaa` when there is an alpha. */
export function fromHsv({ h, s, v, a }: Hsv): string {
    const at = (n: number) => {
        const k = (n + h / 60) % 6
        return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255)
    }
    return hexOf(at(5), at(3), at(1)) + (a === undefined ? '' : byte(a))
}

/** The alpha of a `#rrggbbaa` color, from 0 to 1. It is 1 for a color without an alpha. */
export function alphaOf(hex: string): number {
    return hex.length === 9 ? Number.parseInt(hex.slice(7, 9), 16) / 255 : 1
}

/** Sets the alpha of a `#rrggbb` or `#rrggbbaa` color. The result is `#rrggbbaa`. */
export function withAlpha(hex: string, alpha: number): string {
    return hex.slice(0, 7) + byte(alpha)
}

function hexOf(r: number, g: number, b: number): string {
    return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

/** An alpha of 0 to 1 as two hex digits. */
function byte(alpha: number): string {
    return Math.round(Math.min(1, Math.max(0, alpha)) * 255)
        .toString(16)
        .padStart(2, '0')
}
