import type { WordsPart } from '../lib/words'
import type { PlaybackTimelineWords } from './PlaybackTimeline'

export const PLAYBACK_TIMELINE_WORDS: PlaybackTimelineWords = {
    live: 'Live',
    goLive: 'Back to live',
    play: 'Play',
    pause: 'Pause',
    stepBack: 'Step back',
    stepForward: 'Step forward',
    position: 'Time shown',
}

/** Where a catalog holds a playback timeline's words. */
export const PLAYBACK_TIMELINE_PART: WordsPart<PlaybackTimelineWords> = { id: 'playbackTimeline', words: PLAYBACK_TIMELINE_WORDS }

/** How near the live edge, in pixels, a drag lets go to return to live. */
export const LIVE_SNAP = 8

/**
 * The time a point on the axis stands for, or null for live: at or past the live edge, or within
 * `snap` pixels of it.
 */
export function scrubTime(x: number, width: number, from: number, to: number, live: number, snap: number = LIVE_SNAP): number | null {
    if (width <= 0) return null
    const at = from + (Math.min(Math.max(x, 0), width) / width) * (to - from)
    const liveX = ((live - from) / Math.max(to - from, 1)) * width
    if (at >= live || liveX - x <= snap) return null
    return Math.max(at, from)
}

/** A time moved by `by` milliseconds and held between the axis's start and the live edge, past which it is live (null). */
export function stepTime(value: number | null, by: number, from: number, live: number): number | null {
    const next = (value ?? live) + by
    if (next >= live) return null
    return Math.max(next, from)
}
