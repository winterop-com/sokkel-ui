/**
 * More than one file as one timeline, for a book or a long work in parts. The files are given by their
 * lengths in seconds, in the order of playback.
 *
 * The user scrubs, reads the time and chooses chapters on the full work, but a media element plays one file
 * at a time. These functions change a position in the full work into a file and an offset in it, and back.
 * Chapters are also positions in the full work. Thus a chapter can start in one file and end in another, and
 * `chapterIndex` in `chapters` finds the current one.
 */

/** The place of a position in the full work: the index of the file, and the seconds from its start. */
export interface TimelinePlace {
    file: number
    offset: number
}

/** A length that is a finite number of seconds, or none. */
function length(seconds: number | undefined): number {
    return seconds !== undefined && Number.isFinite(seconds) && seconds > 0 ? seconds : 0
}

/** The start of each file in the full work, in seconds. */
export function fileStarts(durations: readonly number[]): number[] {
    const starts: number[] = []
    let start = 0
    for (const duration of durations) {
        starts.push(start)
        start += length(duration)
    }
    return starts
}

/** The length of the full work, which is the sum of all files. */
export function timelineDuration(durations: readonly number[]): number {
    return durations.reduce((sum, duration) => sum + length(duration), 0)
}

/**
 * The file that contains `position`, and the offset in it. The position where one file ends and the next
 * starts belongs to the next file. A position before the start gives the start. A position at or after the
 * end gives the end of the last file, which is the position of a finished book.
 */
export function fileAt(durations: readonly number[], position: number): TimelinePlace {
    if (durations.length === 0) return { file: 0, offset: 0 }
    const wanted = Number.isFinite(position) ? Math.max(0, position) : 0
    let start = 0
    for (let file = 0; file < durations.length; file += 1) {
        const end = start + length(durations[file])
        if (wanted < end) return { file, offset: wanted - start }
        start = end
    }
    const last = durations.length - 1
    return { file: last, offset: length(durations[last]) }
}

/**
 * The position in the full work that is `offset` seconds into `file`. For a file that is not in the timeline,
 * the offset counts from the start.
 */
export function timelinePosition(durations: readonly number[], file: number, offset: number): number {
    const start = fileStarts(durations)[file] ?? 0
    return start + (Number.isFinite(offset) ? Math.max(0, offset) : 0)
}

/**
 * Changes the chapters of each file into chapters of the full work, for example when each part of a book has
 * its own chapters. `chapters[file]` contains those of a file, with starts from the start of the file. The
 * function adds the start of the file to each.
 */
export function chaptersAcrossFiles<C extends { start: number }>(
    durations: readonly number[],
    chapters: readonly (readonly C[] | undefined)[],
): C[] {
    const starts = fileStarts(durations)
    return chapters.flatMap((within, file) => (within ?? []).map((chapter) => ({ ...chapter, start: (starts[file] ?? 0) + chapter.start })))
}
