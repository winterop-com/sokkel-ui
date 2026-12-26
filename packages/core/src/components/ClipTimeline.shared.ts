import type { WordsPart, WordMessages } from '../lib/words'
import type { ClipTimelineWords } from './ClipTimeline'

export const CLIP_TIMELINE_WORDS: ClipTimelineWords = {
    label: 'Timeline',
    playhead: 'Playhead',
    kinds: { video: 'Video', audio: 'Audio', title: 'Title' },
    mute: 'Mute',
    lock: 'Lock',
    hide: 'Hide',
    clip: (label, start, end) => `${label}, ${start} to ${end}`,
    start: (at) => `Start ${at}`,
    length: (length) => `Length ${length}`,
    moved: (clip, at, track) => (track === undefined ? `${clip} moved to ${at}` : `${clip} moved to ${track} at ${at}`),
    trimmed: (clip, length) => `${clip} trimmed to ${length}`,
    split: (clip, at) => `${clip} split at ${at}`,
    deleted: (count, ripple) =>
        `${count === 1 ? 'Clip' : `${count.toLocaleString('en-US')} clips`} deleted${ripple ? ', the gap closed' : ''}`,
    blocked: (clip) => `${clip} cannot go there`,
    dropped: (item, track, at) => `${item} added to ${track} at ${at}`,
    at: (at) => `Playhead at ${at}`,
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomFit: 'Fit',
}

/** Where a catalog holds a clip timeline's words, and the arguments its phrases name. */
export const CLIP_TIMELINE_PART: WordsPart<ClipTimelineWords> = {
    id: 'clipTimeline',
    words: CLIP_TIMELINE_WORDS,
    args: {
        clip: 'label start end',
        start: 'at',
        length: 'length',
        moved: 'clip at track',
        trimmed: 'clip length',
        split: 'clip at',
        deleted: 'count ripple',
        blocked: 'clip',
        dropped: 'item track at',
        at: 'at',
    },
}

/** A clip timeline's phrases as ICU messages in English, for the catalog. */
export const CLIP_TIMELINE_MESSAGES: WordMessages<ClipTimelineWords> = {
    clip: '{label}, {start} to {end}',
    start: 'Start {at}',
    length: 'Length {length}',
    moved: '{track, select, undefined {{clip} moved to {at}} other {{clip} moved to {track} at {at}}}',
    trimmed: '{clip} trimmed to {length}',
    split: '{clip} split at {at}',
    deleted: '{count, plural, =1 {Clip} other {# clips}} deleted{ripple, select, true {, the gap closed} other {}}',
    blocked: '{clip} cannot go there',
    dropped: '{item} added to {track} at {at}',
    at: 'Playhead at {at}',
}

/** The least room a tick's label takes, in pixels. */
const TICK_ROOM = 88

/** The steps ticks are placed at, in seconds, past the frame steps. */
const SECOND_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600]

/** The minimum and maximum width of a second, in pixels, for a zoom that the timeline asks for. */
export const CLIP_TIMELINE_ZOOM = { min: 0.05, max: 600 } as const

/**
 * The minimum zoom of a fitted view. With `pixelsPerSecond`, a typical clip of 4 seconds keeps 64
 * pixels. That is enough for its padding and the first five or six characters of its label.
 *
 * `room` is the width of the lanes on a laptop. If a timeline at the minimum zoom is wider than
 * `room`, its zoom is the one that fits it in `room`. Thus a long timeline still fits on a desktop.
 */
export const CLIP_TIMELINE_FIT = { pixelsPerSecond: 64 / 4, room: 960 } as const

/**
 * The zoom at which a timeline of `length` seconds fits in lanes `room` pixels wide. It is never less
 * than the smaller of these two: `CLIP_TIMELINE_FIT.pixelsPerSecond`, and the zoom that fits `length`
 * in `CLIP_TIMELINE_FIT.room`. At that minimum, the lanes can be wider than the space, and scroll.
 */
export function clipFitZoom(room: number, length: number): number {
    const span = Math.max(length, 1)
    return Math.max(room / span, Math.min(CLIP_TIMELINE_FIT.pixelsPerSecond, CLIP_TIMELINE_FIT.room / span))
}

export const NEAR = 1e-6

/** A time as timecode, `HH:MM:SS:FF`, at `fps` frames per second. */
export function formatTimecode(seconds: number, fps: number = 30): string {
    const rate = Math.max(Math.round(fps), 1)
    const frames = Math.round(Math.max(seconds, 0) * rate)
    const whole = Math.floor(frames / rate)
    const pad = (value: number, width = 2) => String(value).padStart(width, '0')
    return `${pad(Math.floor(whole / 3600))}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}:${pad(frames % rate, String(rate - 1).length)}`
}

/** The nearest target to `time` within `reach` seconds, or undefined. */
export function nearest(time: number, targets: readonly number[], reach: number): number | undefined {
    let best: number | undefined
    for (const target of targets) {
        const distance = Math.abs(target - time)
        if (distance <= reach && (best === undefined || distance < Math.abs(best - time))) best = target
    }
    return best
}

/** A time after a snap to the nearest of `targets` within `reach` seconds, or if there is none, to the nearest frame. */
export function snapTime(time: number, targets: readonly number[], reach: number, fps: number = 30): number {
    return nearest(time, targets, reach) ?? Math.round(time * fps) / fps
}

/**
 * Where a clip of `duration` seconds lands among the clips of its track, for a requested start at
 * `start`. It never lands on another clip. If the requested place is free, it lands there. If not, it
 * lands in the nearest free place beside a clip in the way. The result is null when no such place is
 * within the clip's own length of the requested place.
 */
export function placeClip(start: number, duration: number, others: readonly { start: number; duration: number }[]): number | null {
    const asked = Math.max(start, 0)
    const free = (at: number) =>
        at >= -NEAR && others.every((other) => at + duration <= other.start + NEAR || at >= other.start + other.duration - NEAR)
    if (free(asked)) return asked
    let best: number | null = null
    for (const other of others)
        for (const at of [other.start + other.duration, other.start - duration])
            if (free(at) && (best === null || Math.abs(at - asked) < Math.abs(best - asked))) best = at
    return best !== null && Math.abs(best - asked) <= duration ? best : null
}

/**
 * The next zoom for a button: `steps` steps of a quarter in, or out when `steps` is below zero. The
 * zoom stays within `CLIP_TIMELINE_ZOOM`.
 */
export function zoomStep(pixelsPerSecond: number, steps: number): number {
    return Math.min(Math.max(pixelsPerSecond * 1.25 ** steps, CLIP_TIMELINE_ZOOM.min), CLIP_TIMELINE_ZOOM.max)
}

/** The step between ticks with labels for a zoom, in seconds: from a few frames at a close zoom, up to an hour. */
export function clipTickStep(pixelsPerSecond: number, fps: number = 30): number {
    const frame = 1 / Math.max(Math.round(fps), 1)
    const steps = [frame, 2 * frame, 5 * frame, 10 * frame, ...SECOND_STEPS]
    return steps.find((step) => step * pixelsPerSecond >= TICK_ROOM) ?? SECOND_STEPS[SECOND_STEPS.length - 1]
}

export const end = (clip: { start: number; duration: number }) => clip.start + clip.duration
