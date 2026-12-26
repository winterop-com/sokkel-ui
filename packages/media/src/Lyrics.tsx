'use client'

import { useMemo, useRef } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { lyricLineAt, parseLyrics, type LyricLine, type ParsedLyrics } from './lrc'
import { useFollow } from './use-follow'
import { LYRICS_PART } from './Lyrics.shared'

export { LYRICS_PART, LYRICS_WORDS } from './Lyrics.shared'

/** The words of the lyrics, each with an English default. */
export interface LyricsWords {
    /** The name of the region that contains the lyrics. */
    label: string
    /** The text for lyrics without lines. */
    none: string
}

export interface LyricsProps {
    lyrics: string | ParsedLyrics
    /** The number of seconds from the start of the current track. */
    position?: number
    onSeek?: (seconds: number) => void
    /** Whether timed lyrics keep the current line in the middle. */
    follow?: boolean
    className?: string
    words?: Partial<LyricsWords>
}

/**
 * The lyrics of the current track. They fill their box and scroll in it. Put them in a panel beside the
 * player, or in the fullscreen view in place of the visualizer (`lyrics` of `MediaBar`).
 *
 * Timed lyrics follow `position`. The current line has the full ink and stays in the middle of the box, and
 * the other lines are faint. Before the first line starts, that line is in the middle. A press on a line
 * seeks to it through `onSeek`. While the user scrolls, and for a few seconds after, the lyrics do not move
 * by themselves. A press on a line starts the follow again immediately.
 *
 * Lyrics without times are a page that starts at the top, verse by verse, and follow nothing.
 *
 * `lyrics` is LRC or plain text, which `parseLyrics` reads, or lines that the app has already read. The lines
 * are larger when the box is as wide as a tablet.
 */
export function Lyrics({ lyrics, position = 0, onSeek, follow = true, className, words }: LyricsProps) {
    const said = useWords(LYRICS_PART, words)
    const read = useMemo(() => (typeof lyrics === 'string' ? parseLyrics(lyrics) : lyrics), [lyrics])
    const at = read.timed ? lyricLineAt(read.lines, position) : -1
    const box = useRef<HTMLDivElement | null>(null)
    const line = useRef<HTMLLIElement | null>(null)
    const { resume } = useFollow(line, at, { mode: 'center', enabled: follow && read.timed, scroller: box })

    return (
        <div
            data-slot="lyrics"
            role="region"
            aria-label={said.label}
            className={cn('@container relative h-full min-h-48 w-full min-w-0', className)}
        >
            <div ref={box} className={cn('absolute inset-0 overflow-y-auto overscroll-contain', read.timed && 'mask-y-from-85%')}>
                {read.lines.length === 0 ? (
                    <p className="flex h-full items-center justify-center px-6 text-sm text-muted-foreground">{said.none}</p>
                ) : read.timed ? (
                    <>
                        <div aria-hidden className="h-1/2" />
                        <ol className="mx-auto flex max-w-3xl flex-col px-6">
                            {read.lines.map((entry, index) => (
                                <li
                                    // Two lines of a chorus share their words, so the place tells them apart.
                                    key={`${String(index)}:${entry.text}`}
                                    ref={index === Math.max(0, at) ? line : undefined}
                                    className={cn(entry.text === '' && 'h-6')}
                                >
                                    {entry.text !== '' && (
                                        <Line
                                            entry={entry}
                                            current={index === at}
                                            onSeek={
                                                onSeek === undefined || entry.time === undefined
                                                    ? undefined
                                                    : () => {
                                                          resume()
                                                          onSeek(entry.time ?? 0)
                                                      }
                                            }
                                        />
                                    )}
                                </li>
                            ))}
                        </ol>
                        <div aria-hidden className="h-1/2" />
                    </>
                ) : (
                    <div className="mx-auto flex max-w-prose flex-col gap-6 px-6 py-8">
                        {verses(read.lines).map((verse, index) => (
                            <p key={index} className="text-base leading-relaxed text-foreground @3xl:text-page">
                                {verse.map((entry, at) => (
                                    <span key={at} className="block">
                                        {entry.text}
                                    </span>
                                ))}
                            </p>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

/** One timed line: inked while sung and faint otherwise, a button that seeks to it when it can. */
function Line({ entry, current, onSeek }: { entry: LyricLine; current: boolean; onSeek?: () => void }) {
    const look = cn(
        'block w-full py-1.5 text-left text-page font-semibold tracking-tight transition-colors duration-300 motion-reduce:transition-none @3xl:text-stat',
        current ? 'text-foreground' : 'text-faint',
    )
    if (onSeek === undefined) {
        return (
            <p aria-current={current || undefined} className={look}>
                {entry.text}
            </p>
        )
    }
    return (
        <button
            type="button"
            aria-current={current || undefined}
            onClick={onSeek}
            className={cn(
                look,
                'cursor-pointer rounded-control outline-none focus-visible:bg-hover',
                !current && 'hover:text-muted-foreground',
            )}
        >
            {entry.text}
        </button>
    )
}

/** Untimed lines in their verses, split at the blank lines between them. */
function verses(lines: readonly LyricLine[]): LyricLine[][] {
    const found: LyricLine[][] = [[]]
    for (const entry of lines) {
        if (entry.text === '') found.push([])
        else found[found.length - 1].push(entry)
    }
    return found.filter((verse) => verse.length > 0)
}
