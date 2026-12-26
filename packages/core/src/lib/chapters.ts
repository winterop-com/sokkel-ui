/**
 * Chapters as the start of each one in seconds, in order from the start of the recording. The time
 * before the start of the first chapter belongs to no chapter. The media and presentation packages
 * both use these functions, so they are in the core.
 */
import type { ReactNode } from 'react'

/** One chapter: its title and its start, in seconds from the start of the recording. */
export interface MediaChapter {
    title: ReactNode
    start: number
}

/** The starts of `chapters`, for `chapterIndex` and the `chapters` of `MediaBar`. */
export function chapterStarts(chapters: readonly MediaChapter[]): number[] {
    return chapters.map((chapter) => chapter.start)
}

/** The time in seconds after which previous goes to the start of the same chapter, and not to the chapter before it. */
export const RESTART_AFTER = 3

/** The index of the chapter at `position`. It is the last chapter that started, or -1 before the first. */
export function chapterIndex(starts: readonly number[], position: number): number {
    let found = -1
    for (let index = 0; index < starts.length; index += 1) {
        if (starts[index] <= position) found = index
        else break
    }
    return found
}

/**
 * The start and the end of chapter `index`. The end is the start of the next chapter, or `duration`
 * for the last one.
 */
export function chapterSpan(starts: readonly number[], index: number, duration: number): { start: number; end: number } {
    const start = starts[index] ?? 0
    const end = index + 1 < starts.length ? starts[index + 1] : duration
    return { start, end: Math.max(start, end) }
}

/**
 * The target of previous: the start of the current chapter. In the first `RESTART_AFTER` seconds of
 * a chapter, it is the start of the chapter before. Before the first chapter, it is the start of the
 * recording.
 */
export function previousChapterStart(starts: readonly number[], position: number): number {
    const index = chapterIndex(starts, position)
    if (index < 0) return 0
    if (position - starts[index] > RESTART_AFTER || index === 0) return starts[index]
    return starts[index - 1]
}

/**
 * The target of a seek to `seconds`. It is never before the start. It is never after `duration`,
 * when that is known as a finite length above zero. Before that, while the metadata loads, only the
 * start is a limit. The result is undefined when `seconds` is not a finite number.
 */
export function seekPoint(seconds: number, duration: number): number | undefined {
    if (!Number.isFinite(seconds)) return undefined
    const from = Math.max(0, seconds)
    return Number.isFinite(duration) && duration > 0 ? Math.min(duration, from) : from
}

/** The target of next: the start of the chapter after the current one, or `undefined` in the last chapter. */
export function nextChapterStart(starts: readonly number[], position: number): number | undefined {
    return starts[chapterIndex(starts, position) + 1]
}

/** The part of `waveform` between `start` and `end`. `waveform` holds the levels for the full recording. */
export function waveformSpan(waveform: readonly number[], duration: number, start: number, end: number): readonly number[] {
    if (duration <= 0 || waveform.length === 0) return waveform
    const from = Math.floor((start / duration) * waveform.length)
    const to = Math.ceil((end / duration) * waveform.length)
    return waveform.slice(from, Math.max(from + 1, to))
}
