import type { TrackAffiliation } from './tracks'

/**
 * The place of a detection at one moment of a video, and the confidence of the detector, from 0 to
 * 1. `t` is in seconds of the video. The box is in shares of the size of the picture from its top
 * left corner, each from 0 to 1. `x` and `w` are shares of its width, and `y` and `h` are shares of
 * its height.
 */
export interface DetectionSample {
    t: number
    x: number
    y: number
    w: number
    h: number
    confidence?: number
}

/**
 * One thing that a detector follows through a video, such as a person or a vehicle. It has the `id`
 * of its track, what it is (`label`), and its affiliation, which gives the same colors as on a map.
 * `samples` are its places, in the order of their times.
 */
export interface Detection {
    id: string
    label?: string
    affiliation?: TrackAffiliation
    samples: readonly DetectionSample[]
}

/** The box of a detection at one moment, and the confidence of the detector there. */
export interface DetectionBox {
    x: number
    y: number
    w: number
    h: number
    confidence?: number
}

export interface DetectionTiming {
    /** The time that a box stays after its last sample, in seconds. */
    hold?: number
    /**
     * The maximum gap between two samples for a smooth move of the box, in seconds. In a longer gap,
     * the box stays for the `hold` and then disappears.
     */
    gap?: number
}

const HOLD = 0.5
const GAP = 1

/**
 * The box of a detection at `time`. Between two samples with a gap of no more than `gap`, it moves
 * smoothly from one to the next. After a sample, it stays for `hold`. Before the first sample, and
 * after the hold, there is no box (`undefined`).
 */
export function detectionAt(detection: Detection, time: number, timing: DetectionTiming = {}): DetectionBox | undefined {
    const { samples } = detection
    const hold = timing.hold ?? HOLD
    const gap = timing.gap ?? GAP
    const next = firstAfter(samples, time)
    const before = next === 0 ? undefined : samples[next - 1]
    if (before === undefined) return undefined
    const after = samples.at(next)
    if (after !== undefined && after.t - before.t <= gap) {
        const share = after.t === before.t ? 0 : (time - before.t) / (after.t - before.t)
        return {
            x: between(before.x, after.x, share),
            y: between(before.y, after.y, share),
            w: between(before.w, after.w, share),
            h: between(before.h, after.h, share),
            confidence: before.confidence,
        }
    }
    if (time - before.t > hold) return undefined
    return { x: before.x, y: before.y, w: before.w, h: before.h, confidence: before.confidence }
}

/**
 * The centers of a detection in the `seconds` before `time`, for a trail behind it. The oldest is
 * first, and the last is its current place. The list is empty while the detection has no box.
 */
export function detectionTrail(
    detection: Detection,
    time: number,
    seconds: number,
    timing: DetectionTiming = {},
): { x: number; y: number }[] {
    const now = detectionAt(detection, time, timing)
    if (now === undefined || seconds <= 0) return []
    const points = detection.samples
        .filter((sample) => sample.t >= time - seconds && sample.t < time)
        .map((sample) => ({ x: sample.x + sample.w / 2, y: sample.y + sample.h / 2 }))
    return [...points, { x: now.x + now.w / 2, y: now.y + now.h / 2 }]
}

/** The index of the first sample later than `time`, or the samples' length when none is. */
function firstAfter(samples: readonly DetectionSample[], time: number): number {
    let low = 0
    let high = samples.length
    while (low < high) {
        const middle = (low + high) >> 1
        if (samples[middle].t <= time) low = middle + 1
        else high = middle
    }
    return low
}

function between(from: number, to: number, share: number): number {
    return from + (to - from) * share
}

/** A period of a video in which one detection is visible, in seconds. */
export interface DetectionSpan {
    id: string
    label?: string
    affiliation?: TrackAffiliation
    start: number
    end: number
}

/**
 * The periods in which each detection is visible, in the order of their starts. A period starts at a
 * sample. It ends `hold` after the last sample before a gap longer than `gap`, as `detectionAt`
 * shows it.
 */
export function detectionSpans(detections: readonly Detection[], timing: DetectionTiming = {}): DetectionSpan[] {
    const hold = timing.hold ?? HOLD
    const gap = timing.gap ?? GAP
    const spans: DetectionSpan[] = []
    for (const detection of detections) {
        let start: number | undefined
        let last = 0
        const close = () => {
            if (start !== undefined)
                spans.push({ id: detection.id, label: detection.label, affiliation: detection.affiliation, start, end: last + hold })
        }
        for (const sample of detection.samples) {
            if (start === undefined) start = sample.t
            else if (sample.t - last > gap) {
                close()
                start = sample.t
            }
            last = sample.t
        }
        close()
    }
    return spans.sort((a, b) => a.start - b.start)
}

/**
 * The square part of a picture that contains a box, with space around it from `room`. `aspect` is
 * the width of the picture for each unit of height. The result is in shares of the picture, as the
 * box is. It is centered on the box and stays inside the picture.
 */
export function cropAround(box: DetectionBox, aspect: number, room = 1.4): DetectionBox {
    const side = Math.min(1, Math.max(box.w * aspect, box.h) * room)
    const w = Math.min(1, side / aspect)
    const h = side
    const inside = (middle: number, size: number) => Math.min(1 - size, Math.max(0, middle - size / 2))
    return { x: inside(box.x + box.w / 2, w), y: inside(box.y + box.h / 2, h), w, h }
}

/** The CSS background size and position that show `crop` of a picture so that it fills its box. */
export function cropBackground(crop: DetectionBox): { backgroundSize: string; backgroundPosition: string } {
    const at = (start: number, size: number) => (size >= 1 ? 0 : (start / (1 - size)) * 100)
    return {
        backgroundSize: `${String(100 / crop.w)}% ${String(100 / crop.h)}%`,
        backgroundPosition: `${String(at(crop.x, crop.w))}% ${String(at(crop.y, crop.h))}%`,
    }
}
