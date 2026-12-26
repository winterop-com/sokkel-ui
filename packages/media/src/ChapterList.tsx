import { chapterIndex, chapterSpan, chapterStarts, type MediaChapter } from '@winterop-com/sokkel-ui/lib/chapters'
import { formatTime } from '@winterop-com/sokkel-ui/media/time'
import { TrackList, type Track, type TrackListWords, type TrackProgress } from './TrackList'

export { chapterStarts } from '@winterop-com/sokkel-ui/lib/chapters'
export type { MediaChapter } from '@winterop-com/sokkel-ui/lib/chapters'

export interface ChapterListProps {
    chapters: readonly MediaChapter[]
    /** The length of the full work, in seconds. The last chapter ends there. */
    duration: number
    /** The number of seconds from the start of the full work. The chapter at this position has a mark. */
    position?: number
    playing?: boolean
    onSeek?: (seconds: number) => void
    progress?: TrackProgress
    /** Whether the list keeps the current chapter in view when it changes. */
    follow?: boolean
    variant?: 'boxed' | 'plain'
    className?: string
    words?: Partial<TrackListWords>
}

/**
 * The chapters of a book, a podcast or a long work, in order. Each row has the number of the chapter, its
 * title above its start time, and its length at the end. The last chapter continues to `duration`.
 *
 * The chapter at `position` has the same mark as the current row in `TrackList`. When it is out of view, the
 * list scrolls it to the middle, but never while the user scrolls. A press on a chapter seeks to its start
 * through `onSeek`. `progress` shows how much of the current chapter has played, as the time left or as a
 * line along the bottom of the row.
 *
 * The chapters and the position are in the time of the full work, the same as the `chapters` (from
 * `chapterStarts`) and the `timeline` of `MediaBar`. For a book in more than one file, `fileAt` and
 * `timelinePosition` in `timeline` change a position in the full work into a file and back. Thus a chapter
 * can continue across files.
 */
export function ChapterList({
    chapters,
    duration,
    position,
    playing = false,
    onSeek,
    progress,
    follow = true,
    variant = 'boxed',
    className,
    words,
}: ChapterListProps) {
    const starts = chapterStarts(chapters)
    const index = position === undefined ? -1 : chapterIndex(starts, position)
    const tracks: Track[] = chapters.map((chapter, at) => {
        const span = chapterSpan(starts, at, duration)
        return {
            id: String(at),
            number: at + 1,
            title: chapter.title,
            subtitle: <span className="font-mono tabular-nums">{formatTime(chapter.start)}</span>,
            duration: span.end - span.start,
        }
    })
    return (
        <TrackList
            tracks={tracks}
            current={index < 0 ? undefined : String(index)}
            playing={playing}
            position={index < 0 || position === undefined ? undefined : position - starts[index]}
            progress={progress}
            follow={follow}
            onPlay={onSeek === undefined ? undefined : (track) => onSeek(starts[Number(track.id)])}
            variant={variant}
            className={className}
            words={words}
        />
    )
}
