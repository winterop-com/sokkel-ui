/**
 * One frame of sound as numbers that a canvas paints. This module folds the bins of an analyser
 * into bands, and shapes and settles the level of each band from frame to frame. It also calculates
 * the places of the bars, the area's curve, the wave's trace and the ring's spokes. All functions
 * are pure, so that the shapes have tests and the component only paints them.
 */

/**
 * How the drawing of the sound looks. `spectrum` is a row of bars. `area` joins the tops of the
 * bars into a filled curve. `wave` traces the waveform itself, like an oscilloscope. `ring` is a
 * circle of bars that point out.
 */
export type SoundKind = 'spectrum' | 'area' | 'wave' | 'ring'

export const SOUND_KINDS: readonly SoundKind[] = ['spectrum', 'area', 'wave', 'ring']

/** One frame of a sixty-per-second screen, in milliseconds, the step the rates below are given in. */
const FRAME_MS = 1000 / 60

/** The place of a spectrum's bars or an area's curve: at the bottom, or around the middle line. */
export type SoundAlign = 'bottom' | 'center'

/**
 * The name of a color ramp for the drawing. Each ramp uses the theme's tokens, so it changes with
 * the theme. `heat` goes from the warning ink to the critical ink. `cool` goes from teal through
 * blue to violet, and `lagoon` from green through teal to violet. `ink` goes from the muted ink to
 * the text's ink, and `primary` from the muted ink to the theme's primary.
 */
export type SoundRampName = 'heat' | 'cool' | 'lagoon' | 'ink' | 'primary'

/** The stops of the named ramps as token names, quiet first. */
export const SOUND_RAMPS: Readonly<Record<SoundRampName, readonly string[]>> = {
    heat: ['warning', 'critical'],
    cool: ['kind-teal', 'kind-blue', 'kind-violet'],
    lagoon: ['kind-green', 'kind-teal', 'kind-violet'],
    ink: ['muted-foreground', 'foreground'],
    primary: ['muted-foreground', 'primary'],
}

/**
 * The colors of a drawing from quiet to loud. It is a named ramp, or a list of stops. Each stop is
 * a token by name (`warning`, `primary`) or a CSS color (`oklch(0.7 0.15 30)`, `var(--brand)`).
 */
export type SoundRamp = SoundRampName | readonly string[]

/**
 * What decides the color of a bar on its ramp. With `height`, the ramp goes up the box, so a tall
 * bar has every color on its way up. With `level`, each bar has only the color of its loudness. An
 * area and a wave always use the height, and a wave uses its distance from the middle.
 */
export type SoundRampBy = 'height' | 'level'

/**
 * An effect over the drawing. `glow` adds a glow in the drawing's own colors. `trails` leaves a
 * short afterimage of the previous frames, which fades.
 */
export type SoundEffect = 'none' | 'glow' | 'trails'

/** The stops of a ramp, quiet first: the tokens of a named ramp, or the given stops. */
export function rampStops(ramp: SoundRamp): readonly string[] {
    return typeof ramp === 'string' ? (SOUND_RAMPS[ramp as SoundRampName] ?? []) : ramp
}

/**
 * A stop as a CSS color. A bare name is read as a token, or as the CSS color of that name when
 * there is no such token. All other text is a CSS color as written.
 */
export function stopColor(stop: string): string {
    const name = stop.trim()
    return /^[a-z][a-z0-9-]*$/i.test(name) ? `var(--${name}, ${name})` : name
}

/**
 * `count` colors at equal distances along the given stops, quiet first. The stops must already be
 * resolved. Each color is a mix in oklab of the two stops on its sides, so that a ramp with only a
 * few stops looks smooth.
 */
export function rampSteps(stops: readonly string[], count: number): string[] {
    const first = stops[0]
    if (first === undefined || count <= 0) return []
    if (stops.length === 1 || count === 1) return Array.from({ length: count }, () => first)
    return Array.from({ length: count }, (_, index) => {
        const at = (index / (count - 1)) * (stops.length - 1)
        const below = Math.min(stops.length - 2, Math.floor(at))
        const share = Math.round((at - below) * 100)
        const from = stops[below] ?? first
        const to = stops[below + 1] ?? from
        if (share <= 0) return from
        if (share >= 100) return to
        return `color-mix(in oklab, ${from}, ${to} ${String(share)}%)`
    })
}

/** The step on a ramp of `count` steps for a level from 0 to 1. */
export function rampIndex(level: number, count: number): number {
    if (count <= 1 || !(level > 0)) return 0
    return Math.round(Math.min(1, level) * (count - 1))
}

/** One color stop of a canvas gradient: its place along the gradient, from 0 to 1, and its step of the ramp. */
export interface RampStop {
    offset: number
    step: number
}

/**
 * The places of `count` steps of a ramp along a gradient. From a baseline, quiet is at 0 and loud
 * is at 1. Around the middle (`centered`), quiet is at the middle and loud is at both ends. Thus a
 * bar above the middle line and a bar below it have the same colors.
 */
export function rampAlong(count: number, centered: boolean): RampStop[] {
    if (count <= 0) return []
    const share = (step: number) => (count === 1 ? 0 : step / (count - 1))
    if (!centered) return Array.from({ length: count }, (_, step) => ({ offset: share(step), step }))
    const stops: RampStop[] = []
    for (let step = count - 1; step >= 0; step -= 1) stops.push({ offset: 0.5 - share(step) / 2, step })
    for (let step = 1; step < count; step += 1) stops.push({ offset: 0.5 + share(step) / 2, step })
    return stops
}

/** The share of a reflected spectrum's height that the reflection takes, below the baseline. */
export const MIRROR_SHARE = 0.3

/** The place of bars with a reflection, in a box of this height: the baseline, and the room for the reflection under it. */
export function mirrorBase(height: number): { base: number; room: number } {
    const room = Math.max(0, Math.round(height * MIRROR_SHARE))
    return { base: Math.max(0, height - room), room }
}

/** The share of the previous drawing that is removed in each sixtieth of a second while trails are on. */
export const TRAIL_FADE = 0.24

/**
 * The share of the last picture to remove before the next one is drawn, after `elapsedMs`. Trails
 * thus have the same length on a fast screen and a slow one. They fade to nothing in about a sixth
 * of a second.
 */
export function trailFade(elapsedMs: number): number {
    const steps = Math.max(0, elapsedMs) / FRAME_MS
    return Math.min(1, 1 - (1 - TRAIL_FADE) ** steps)
}

/** One static picture of sound, drawn without audio, such as a story's frame or levels that an app already has. */
export interface SoundFrame {
    /** The loudness of each band from low to high, from 0 to 1, for a spectrum, an area or a ring. */
    levels?: readonly number[]
    /** The waveform, each sample from -1 to 1, for a wave. */
    samples?: readonly number[]
}

/** The frequency range of the bands, in hertz. */
export interface SoundRange {
    low: number
    high: number
}

/** The range with most of the visible content of music. */
export const MUSIC_RANGE: SoundRange = { low: 40, high: 14_000 }

/** The range of a voice's fundamentals and formants. */
export const VOICE_RANGE: SoundRange = { low: 80, high: 8000 }

/** A band's weight at the low end and at the high end: music is loud at the bottom and thin at the top. */
const LOW_WEIGHT = 0.82
const HIGH_WEIGHT = 1.2

/** Above 1, quiet bands sink and loud ones stand out. */
const CONTRAST = 1.35

/**
 * The level of a band as drawn. `byte` is the analyser's value for the band, from 0 to 255, already
 * scaled between the analyser's quietest and loudest decibels. `place` is the band's place from low
 * (0) to high (1).
 */
export function shapeLevel(byte: number, place: number): number {
    if (!(byte > 0)) return 0
    const weight = LOW_WEIGHT + (HIGH_WEIGHT - LOW_WEIGHT) * Math.min(1, Math.max(0, place))
    return Math.min(1, (Math.min(255, byte) / 255) ** CONTRAST * weight)
}

/**
 * Folds the frequency bins of an analyser into `count` bands, low to high, each from 0 to 1. The
 * bands have equal distances in pitch. The bins have equal distances from 0 to half the sample
 * rate, so a low band contains a few bins and a high one hundreds. A band narrower than a bin uses
 * a value between the two nearest bins. Thus bands at the low end do not repeat one bin.
 */
export function bandLevels(bins: ArrayLike<number>, count: number, sampleRate: number, range: SoundRange = MUSIC_RANGE): number[] {
    if (bins.length === 0 || count <= 0 || !(sampleRate > 0)) return []
    const binHz = sampleRate / 2 / bins.length
    const low = Math.max(binHz / 2, range.low)
    const high = Math.max(low * 1.01, Math.min(sampleRate / 2, range.high))
    const ratio = high / low
    const levels: number[] = []
    for (let band = 0; band < count; band += 1) {
        // Bin positions on a scale where bin i covers [i, i + 1).
        const from = (low * ratio ** (band / count)) / binHz
        const to = (low * ratio ** ((band + 1) / count)) / binHz
        const byte = to - from < 1 ? between(bins, Math.sqrt(from * to)) : mean(bins, from, to)
        levels.push(shapeLevel(byte, count === 1 ? 0 : band / (count - 1)))
    }
    return levels
}

/** The average of the bins from `from` up to `to`, never fewer than one. */
function mean(bins: ArrayLike<number>, from: number, to: number): number {
    const first = Math.min(bins.length - 1, Math.floor(from))
    const last = Math.min(bins.length, Math.max(first + 1, Math.ceil(to)))
    let total = 0
    for (let bin = first; bin < last; bin += 1) total += bins[bin] ?? 0
    return total / (last - first)
}

/** The level at a point on the bin scale, straight between the middles of the two nearest bins. */
function between(bins: ArrayLike<number>, at: number): number {
    const position = Math.min(bins.length - 1, Math.max(0, at - 0.5))
    const below = Math.floor(position)
    const above = Math.min(bins.length - 1, below + 1)
    const lean = position - below
    return (bins[below] ?? 0) * (1 - lean) + (bins[above] ?? 0) * lean
}

/** Stretches or shrinks the levels to `count`, with a linear value between neighbors, so that a static frame fits any width. */
export function resample(levels: readonly number[], count: number): number[] {
    if (count <= 0 || levels.length === 0) return []
    if (levels.length === count) return [...levels]
    if (levels.length === 1 || count === 1) return Array.from({ length: count }, () => levels[0] ?? 0)
    return Array.from({ length: count }, (_, index) => {
        const at = (index / (count - 1)) * (levels.length - 1)
        const below = Math.floor(at)
        const above = Math.min(levels.length - 1, below + 1)
        return (levels[below] ?? 0) + ((levels[above] ?? 0) - (levels[below] ?? 0)) * (at - below)
    })
}

/**
 * The share of the distance that a band moves toward a louder reading in one sixtieth of a second.
 * `RELEASE` is the share toward a quieter reading.
 */
export const ATTACK = 0.55
export const RELEASE = 0.14

/**
 * Settles the levels of this frame against those of the last frame. A band rises most of the way to
 * a louder reading at once, and falls slowly. Thus a hit is clear, and the bars do not flicker with
 * the transform. The rates are for a sixtieth of a second, so that a faster screen moves at the
 * same speed. A band that was not in the last frame starts from zero.
 */
export function settle(previous: readonly number[], target: readonly number[], elapsedMs = FRAME_MS): number[] {
    const steps = Math.max(0, elapsedMs) / FRAME_MS
    const rise = 1 - (1 - ATTACK) ** steps
    const fall = 1 - (1 - RELEASE) ** steps
    return target.map((wanted, index) => {
        const current = previous[index] ?? 0
        return current + (wanted - current) * (wanted > current ? rise : fall)
    })
}

/** Whether every value is within `threshold` of zero. Such a frame does not need a new paint. */
export function isQuiet(values: ArrayLike<number>, threshold = 0.004): boolean {
    for (let index = 0; index < values.length; index += 1) {
        if (Math.abs(values[index] ?? 0) > threshold) return false
    }
    return true
}

/** The width of a bar, the gap between two bars, and the start of the first bar. */
export interface BarLayout {
    bar: number
    gap: number
    offset: number
}

/**
 * The places of `count` bars across `width`. The gap is a share of the slot of each bar. It is at
 * least one pixel, so that bars stay apart on a strip and on a full screen. There is no gap when a
 * slot is narrower than 3 pixels. With `widest`, bars are never wider than that, and the row is
 * centered in its room.
 */
export function barLayout(width: number, count: number, widest = Number.POSITIVE_INFINITY): BarLayout {
    if (count <= 0 || width <= 0) return { bar: 0, gap: 0, offset: 0 }
    const slot = width / count
    const gap = slot < 3 ? 0 : Math.max(1, Math.round(slot * 0.22))
    const bar = Math.max(0.5, Math.min(widest, (width - gap * (count - 1)) / count))
    const used = bar * count + gap * (count - 1)
    return { bar, gap, offset: Math.max(0, (width - used) / 2) }
}

/** The room one bar and its gap take, for working out how many bars a width holds. */
const BAR_SLOT = 8
/** The room one point of an area's curve takes. */
const AREA_SLOT = 14
/** The room one spoke takes around a ring's inner circle. */
const SPOKE_SLOT = 7

/** The number of bands that a kind draws in a box of this size when the app gives no count. */
export function autoBands(kind: SoundKind, width: number, height: number): number {
    const clamp = (value: number, least: number, most: number) => Math.round(Math.min(most, Math.max(least, value)))
    switch (kind) {
        case 'spectrum':
            return clamp(width / BAR_SLOT, 8, 192)
        case 'area':
            return clamp(width / AREA_SLOT, 12, 96)
        case 'ring':
            // Half the circle carries the bands and the other half mirrors them.
            return clamp((Math.PI * ringRadii(width, height).inner) / SPOKE_SLOT, 12, 96)
        case 'wave':
            return 0
    }
}

/** A place on the canvas, in CSS pixels. */
export interface Point {
    x: number
    y: number
}

/**
 * The tops of the bands across the width, with one point at the middle of each band. A point is
 * above `base` by `reach` at full level. The canvas joins the points through the midpoints between
 * neighbors and closes the curve down to the base. The curve never goes past a band.
 */
export function areaPoints(levels: readonly number[], width: number, base: number, reach: number): Point[] {
    if (levels.length === 0 || width <= 0) return []
    const step = width / levels.length
    return levels.map((level, index) => ({ x: step * (index + 0.5), y: base - Math.min(1, Math.max(0, level)) * reach }))
}

/** The number of samples across the width of a wave: a few hundredths of a second, or a few cycles. */
export const WAVE_SPAN = 640

/**
 * The start of the window of a wave. It is the first place in the first half where the signal rises
 * through zero, like the trigger of an oscilloscope. Thus the trace of one frame has the same place
 * as the last one and does not move sideways. The result is zero when the signal never crosses.
 */
export function triggerAt(samples: ArrayLike<number>, span: number): number {
    const last = samples.length - span
    for (let index = 1; index <= last; index += 1) {
        if ((samples[index - 1] ?? 0) < 0 && (samples[index] ?? 0) >= 0) return index
    }
    return 0
}

/** The share of a wave's held peak that stays from one sixtieth of a second to the next. */
export const PEAK_HOLD = 0.99
/** The maximum gain of a quiet wave. */
export const MOST_GAIN = 4
/** The share of the room either side of the middle a wave's loud moments reach. */
const WAVE_HEADROOM = 0.9

/** The held peak of a wave after this frame. A louder sample raises it at once, and after that it falls slowly. */
export function holdPeak(previous: number, samples: ArrayLike<number>, elapsedMs = FRAME_MS): number {
    let peak = 0
    for (let index = 0; index < samples.length; index += 1) peak = Math.max(peak, Math.abs(samples[index] ?? 0))
    return Math.max(peak, previous * PEAK_HOLD ** (Math.max(0, elapsedMs) / FRAME_MS))
}

/** The gain of a wave with this held peak. With it, a quiet mix still fills the room, and a loud one stays away from the edges. */
export function waveGain(peak: number): number {
    if (!(peak > 0)) return 1
    return Math.min(MOST_GAIN, WAVE_HEADROOM / peak)
}

/** The trace of the wave across `width`. Its middle is at half the height, and full scale is at the edges. */
export function wavePoints(samples: ArrayLike<number>, width: number, height: number): Point[] {
    if (width <= 0 || height <= 0) return []
    const middle = height / 2
    if (samples.length < 2)
        return [
            { x: 0, y: middle },
            { x: width, y: middle },
        ]
    const points: Point[] = []
    for (let index = 0; index < samples.length; index += 1) {
        const level = Math.min(1, Math.max(-1, samples[index] ?? 0))
        points.push({ x: (index / (samples.length - 1)) * width, y: middle - level * middle })
    }
    return points
}

/** The middle circle of a ring, and the reach of its spokes past that circle, for a box of this size. */
export function ringRadii(width: number, height: number): { inner: number; reach: number } {
    const half = Math.max(0, Math.min(width, height) / 2)
    return { inner: half * 0.46, reach: half * 0.46 }
}

/** One spoke of a ring, from its start on the circle to its end. */
export interface Spoke {
    from: Point
    to: Point
    level: number
}

/**
 * The spokes of the ring around `center`. The bands go from the top down the right side, low to
 * high, and the left side is a mirror of them. Thus the ring is symmetrical about its vertical
 * line. Each spoke extends from the inner circle by its level of `reach`, and by at least `least`.
 */
export function ringSpokes(levels: readonly number[], center: Point, inner: number, reach: number, least = 0): Spoke[] {
    const count = levels.length
    const spokes: Spoke[] = []
    for (const side of [1, -1]) {
        levels.forEach((raw, index) => {
            const level = Math.min(1, Math.max(0, raw))
            const angle = -Math.PI / 2 + side * Math.PI * ((index + 0.5) / count)
            const length = Math.max(least, level * reach)
            const cos = Math.cos(angle)
            const sin = Math.sin(angle)
            spokes.push({
                from: { x: center.x + cos * inner, y: center.y + sin * inner },
                to: { x: center.x + cos * (inner + length), y: center.y + sin * (inner + length) },
                level,
            })
        })
    }
    return spokes
}
