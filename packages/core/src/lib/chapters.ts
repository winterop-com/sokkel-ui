/**
 * Chapters as the seconds each one starts at, in order from the start of what plays. The first
 * chapter starts where its start says; anything before it belongs to no chapter. The media and
 * presentation packages both read them, so they live in the core.
 */
import type { ReactNode } from 'react'

/** One chapter: its title and where it starts, in seconds from the start of the whole. */
export interface MediaChapter {
    title: ReactNode
    start: number
}

/** The starts of `chapters`, as `chapterIndex` and `MediaBar`'s `chapters` take them. */
export function chapterStarts(chapters: readonly MediaChapter[]): number[] {
    return chapters.map((chapter) => chapter.start)
}

/** How long into a chapter previous goes back to its start rather than to the chapter before. */
export const RESTART_AFTER = 3

/** The chapter playing at `position`: the last one started by then, or -1 before the first. */
export function chapterIndex(starts: readonly number[], position: number): number {
    let found = -1
    for (let index = 0; index < starts.length; index += 1) {
        if (starts[index] <= position) found = index
        else break
    }
    return found
}

/** Where chapter `index` starts and ends: at the next chapter's start, or at `duration` for the last. */
export function chapterSpan(starts: readonly number[], index: number, duration: number): { start: number; end: number } {
    const start = starts[index] ?? 0
    const end = index + 1 < starts.length ? starts[index + 1] : duration
    return { start, end: Math.max(start, end) }
}

/**
 * Where previous goes: the start of the chapter playing, or the start of the one before it within
 * the first `RESTART_AFTER` seconds of a chapter. Before the first chapter, the start of what plays.
 */
export function previousChapterStart(starts: readonly number[], position: number): number {
    const index = chapterIndex(starts, position)
    if (index < 0) return 0
    if (position - starts[index] > RESTART_AFTER || index === 0) return starts[index]
    return starts[index - 1]
}

/**
 * Where a seek to `seconds` lands: no earlier than the start, and no later than `duration` once it
 * is known, a finite length above zero; before that, as metadata loads, only the start bounds it.
 * Nowhere when `seconds` is not a finite number.
 */
export function seekPoint(seconds: number, duration: number): number | undefined {
    if (!Number.isFinite(seconds)) return undefined
    const from = Math.max(0, seconds)
    return Number.isFinite(duration) && duration > 0 ? Math.min(duration, from) : from
}

/** Where next goes: the start of the chapter after the one playing, or `undefined` in the last. */
export function nextChapterStart(starts: readonly number[], position: number): number | undefined {
    return starts[chapterIndex(starts, position) + 1]
}

/** The part of `waveform`, levels across the whole of what plays, that falls between `start` and `end`. */
export function waveformSpan(waveform: readonly number[], duration: number, start: number, end: number): readonly number[] {
    if (duration <= 0 || waveform.length === 0) return waveform
    const from = Math.floor((start / duration) * waveform.length)
    const to = Math.ceil((end / duration) * waveform.length)
    return waveform.slice(from, Math.max(from + 1, to))
}
