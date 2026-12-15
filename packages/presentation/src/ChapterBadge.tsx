'use client'

import type { ReactNode } from 'react'

import { chapterIndex, type MediaChapter } from '@winterop-com/sokkel-ui/lib/chapters'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { useVideoPicture, useVideoTime } from '@winterop-com/sokkel-ui/media/video-picture'
import { CHAPTER_BADGE_PART, chapterSegments, type ChapterSegment } from './ChapterBadge.shared'
import { VIDEO_OVERLAY_TONE_CLASSES, type VideoOverlaySize, type VideoOverlayTone } from './LowerThird.shared'

export { CHAPTER_BADGE_MESSAGES, CHAPTER_BADGE_PART, CHAPTER_BADGE_WORDS, chapterSegments } from './ChapterBadge.shared'
export type { ChapterSegment } from './ChapterBadge.shared'
export type { MediaChapter } from '@winterop-com/sokkel-ui/lib/chapters'
export type { VideoOverlaySize, VideoOverlayTone } from './LowerThird.shared'

/** The words a chapter badge says, each with an English default. */
export interface ChapterBadgeWords {
    /** What a screen reader hears for "3 / 10" and the title: "Chapter 3 of 10: The harbor at dawn". */
    chapterOf: (number: number, count: number, title?: string) => string
}

/** Each size's count, title and segments, stepping up the type scale as the player grows. */
const SIZES: Record<VideoOverlaySize, { count: string; title: string; segment: string; pad: string }> = {
    sm: {
        count: 'text-xs @lg:text-sm @4xl:text-base',
        title: 'text-2xs @3xl:text-xs @6xl:text-sm',
        segment: 'h-1 w-1.5 @lg:w-2 @4xl:w-3',
        pad: 'gap-1 px-2 py-1.5 @3xl:px-2.5',
    },
    md: {
        count: 'text-sm @lg:text-base @4xl:text-page',
        title: 'text-2xs @lg:text-xs @4xl:text-sm',
        segment: 'h-1 w-2 @lg:w-4 @4xl:h-1.5 @4xl:w-6',
        pad: 'gap-1.5 px-2.5 py-1.5 @lg:px-3 @lg:py-2 @4xl:gap-2 @4xl:px-4 @4xl:py-3',
    },
    lg: {
        count: 'text-base @lg:text-page @4xl:text-stat',
        title: 'text-xs @lg:text-sm @4xl:text-base',
        segment: 'h-1 w-3 @lg:h-1.5 @lg:w-6 @4xl:w-8',
        pad: 'gap-2 px-3 py-2 @lg:px-4 @lg:py-3 @4xl:px-5 @4xl:py-4',
    },
}

/** Each segment's ground: played light, playing in the accent, to come dim. */
const SEGMENT_GROUNDS: Record<Exclude<ChapterSegment, 'current'>, string> = {
    past: 'bg-terminal-foreground',
    later: 'bg-terminal-foreground/25',
}

export interface ChapterBadgeProps {
    /**
     * The chapters, each with its title and the second it starts at, as `ChapterList` takes them:
     * the one playing follows the playhead of the `VideoPlayer` it is drawn in, or `position`.
     */
    chapters?: readonly MediaChapter[]
    /** Where it stands, in seconds, in place of the player's playhead: for a badge drawn outside a player. */
    position?: number
    /** The chapter playing, counted from 0 as `chapterIndex` gives it, in place of finding it from `chapters`. */
    index?: number
    /** How many chapters there are: as many as `chapters` holds by default. */
    count?: number
    /** The title of the chapter playing: its title in `chapters` by default. */
    title?: ReactNode
    /** The title's ink and the segment playing: the theme's own accent by default. */
    tone?: VideoOverlayTone
    /** How large it is drawn, each size stepping up the type scale as the player grows: `md` by default. */
    size?: VideoOverlaySize
    words?: Partial<ChapterBadgeWords>
    className?: string
}

/**
 * Where a long video stands among its chapters, at the upper right of the picture: the chapter's
 * number over how many there are (3 / 10, the number strong and the count muted), its title
 * letter-spaced in capitals in the accent's ink, and under them a bar of one short segment per
 * chapter, those played light, the one playing in the accent and those to come dim, on a dark
 * translucent ground so it reads over any picture. A screen reader hears it as one line, "Chapter 3
 * of 10: The harbor at dawn". On a player narrower than `lg` (a phone's) the title is left to the
 * screen reader, so the badge keeps to its corner beside a lower third.
 *
 * In `VideoPlayer`'s `overlay` it follows the player's playhead through `chapters` (`chapterIndex`
 * finds the one playing) and stays in full screen; outside a player it takes `position`, or the
 * chapter playing as `index` and `count` (and `title`) from the app. Before the first chapter
 * starts it draws nothing.
 */
export function ChapterBadge({
    chapters,
    position,
    index,
    count,
    title,
    tone = 'primary',
    size = 'md',
    words: given,
    className,
}: ChapterBadgeProps) {
    const words = useWords(CHAPTER_BADGE_PART, given)
    const video = useVideoPicture()
    const following = index === undefined && position === undefined && chapters !== undefined
    const time = useVideoTime(following ? video : null)
    const at =
        index ??
        (chapters === undefined
            ? -1
            : chapterIndex(
                  chapters.map((chapter) => chapter.start),
                  position ?? time,
              ))
    const total = count ?? chapters?.length ?? 0
    if (at < 0 || at >= total) return null
    const name = title ?? chapters?.[at]?.title
    const named = name !== undefined && name !== null && name !== false && name !== ''
    const look = SIZES[size]
    const paint = VIDEO_OVERLAY_TONE_CLASSES[tone]
    return (
        <div
            data-slot="chapter-badge"
            className={cn(
                // The inset steps with the player's width, as the lower third's does.
                '[--chapter-badge-inset:--spacing(2)] @lg:[--chapter-badge-inset:--spacing(3)] @4xl:[--chapter-badge-inset:--spacing(6)]',
                'pointer-events-none! absolute end-(--chapter-badge-inset) top-(--chapter-badge-inset) flex max-w-[calc(100%-2*var(--chapter-badge-inset))] flex-col @lg:max-w-1/2',
                'rounded-surface bg-terminal/80 text-terminal-foreground shadow-pop backdrop-blur-sm',
                look.pad,
                className,
            )}
        >
            <p className="flex min-w-0 items-baseline gap-2 @4xl:gap-3">
                <span className="sr-only">
                    {words.chapterOf(at + 1, total, typeof name === 'string' ? name : undefined)}
                    {named && typeof name !== 'string' && <> {name}</>}
                </span>
                <span aria-hidden data-slot="chapter-badge-count" className={cn('shrink-0 whitespace-nowrap tabular-nums', look.count)}>
                    <span className="font-bold">{at + 1}</span>
                    <span className="text-terminal-muted"> / {total}</span>
                </span>
                {named && (
                    <span
                        aria-hidden
                        data-slot="chapter-badge-title"
                        className={cn(
                            'hidden min-w-0 truncate font-semibold tracking-(--text-eyebrow--letter-spacing) uppercase @lg:block',
                            look.title,
                            paint.ink,
                        )}
                    >
                        {name}
                    </span>
                )}
            </p>
            <div aria-hidden data-slot="chapter-badge-segments" className="flex min-w-0 gap-0.5 @lg:gap-1">
                {chapterSegments(at, total).map((segment, place) => (
                    <span
                        key={place}
                        data-segment={segment}
                        className={cn(
                            'min-w-0.5 shrink rounded-mini',
                            look.segment,
                            segment === 'current' ? paint.mark : SEGMENT_GROUNDS[segment],
                        )}
                    />
                ))}
            </div>
        </div>
    )
}
